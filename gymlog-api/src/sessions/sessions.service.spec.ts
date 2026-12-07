import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateSessionDto } from './dtos/create-session.dto.js';
import { QuerySessionsParamsDto } from './dtos/query-sessions.dto.js';
import { Modality, Session } from './dtos/session.dto.js';
import { SessionExceedsDailyVolumeError } from './errors/domain/session-exceeds-daily-volume.error.js';
import { SessionInFutureError } from './errors/domain/session-in-future.error.js';
import { SessionPhysiologicalIncoherenceError } from './errors/domain/session-physiological-incoherence.error.js';
import { SessionsRepository } from './sessions.repository.js';
import { SessionsService } from './sessions.service.js';
import { sessionFixture } from './testing/fixtures/session.fixture.js';
import { createSessionFixture } from './testing/fixtures/create-session.fixture.js';
import { SessionNotFoundError } from './errors/domain/session-not-found.error.js';
import { SessionTooOldForMutationError } from './errors/domain/session-too-old-for-mutation.error.js';

const prismaMock = {
  db: {
    orm: {
      public: {
        Session: {
          all: vi.fn().mockReturnThis(),
          count: vi.fn().mockReturnThis(),
          limit: vi.fn().mockReturnThis(),
          where: vi.fn().mockReturnThis(),
          first: vi.fn().mockReturnThis(),
          create: vi.fn().mockReturnThis(),
          update: vi.fn().mockReturnThis(),
          offset: vi.fn().mockReturnThis(),
          delete: vi.fn().mockReturnThis(),
          orderBy: vi.fn().mockReturnThis(),
          aggregate: vi.fn().mockReturnThis(),
          whereUnique: vi.fn().mockReturnThis(),
        },
      },
    },
  },
};
const shPrismaMock = prismaMock.db.orm.public.Session;

let service: SessionsService;

beforeEach(async () => {
  vi.clearAllMocks();

  const module = await Test.createTestingModule({
    providers: [
      SessionsService,
      SessionsRepository,
      {
        provide: PrismaService,
        useValue: prismaMock,
      },
    ],
  }).compile();

  service = module.get(SessionsService);
});

describe('create', () => {
  it('should return a Session object when the input data is valid and is created/persisted in database.', async () => {
    shPrismaMock.create.mockResolvedValueOnce(sessionFixture);
    shPrismaMock.aggregate.mockResolvedValueOnce({ volume: null });

    const result = await service.create(createSessionFixture)!;

    expect(shPrismaMock.create).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining(createSessionFixture),
    );
    expect(result).toBe(sessionFixture);
  });

  it('should throw SessionInFutureError and not register session when performedAt is a date in future exceeding the tolerance of 5 minutes.', async () => {
    const createFutureSessionDtoMock: CreateSessionDto = {
      ...createSessionFixture,
      performedAt: new Date(Date.now() + 6 * 60 * 1000),
    };

    await expect(() =>
      service.create(createFutureSessionDtoMock),
    ).rejects.toThrow(SessionInFutureError);
    expect(shPrismaMock.create).not.toHaveBeenCalled();
  });

  it('should throw SessionPhysiologicalIncoherenceError and not register session when durationMinutes exceeds 90 minutes while intensity is 5.', async () => {
    const createIncoherentSessionDtoMock: CreateSessionDto = {
      ...createSessionFixture,
      durationMinutes: 91,
      intensity: 5,
    };

    shPrismaMock.aggregate.mockResolvedValueOnce({ volume: null });

    await expect(() =>
      service.create(createIncoherentSessionDtoMock),
    ).rejects.toThrow(SessionPhysiologicalIncoherenceError);
    expect(shPrismaMock.create).not.toHaveBeenCalled();
  });

  it("should throw SessionExceedsDailyVolumeError when attempt to register a session fails for the case where sum of all daily sessions' durationMinutes exceeds the limit of 300.", async () => {
    shPrismaMock.aggregate.mockResolvedValueOnce({ volume: 301 });

    await expect(() => service.create(createSessionFixture)).rejects.toThrow(
      SessionExceedsDailyVolumeError,
    );
    expect(shPrismaMock.create).not.toHaveBeenCalled();
  });
});

describe('findAll', () => {
  it('should return all sessions delegating the query params DTO to the repository', async () => {
    shPrismaMock.all.mockResolvedValue([
      sessionFixture,
      sessionFixture,
      sessionFixture,
    ]);

    const queryParams: QuerySessionsParamsDto = {
      modality: sessionFixture.modality,
      limit: 3,
      page: 2,
    };
    const result = await service.findAll(queryParams);

    expect(result).toMatchObject({
      data: expect.arrayContaining([sessionFixture]),
      meta: {
        page: queryParams.page,
        limit: queryParams.limit,
      },
    });

    expect(shPrismaMock.where).toHaveBeenCalledWith(
      expect.objectContaining({
        modality: queryParams.modality,
      }),
    );
    expect(shPrismaMock.limit).toHaveBeenCalledWith(queryParams.limit);

    shPrismaMock.all.mockReset();
  });
});

describe('findOne', () => {
  it('should return one session matching the Id', async () => {
    shPrismaMock.first.mockResolvedValueOnce(sessionFixture);

    const session = await service.findOne('session-id');

    expect(session).toBe(sessionFixture);
    expect(shPrismaMock.whereUnique).toHaveBeenCalledExactlyOnceWith({
      id: 'session-id',
    });
  });

  it('shoudl throw when session matching the Id is not found', async () => {
    shPrismaMock.first.mockResolvedValueOnce(null);

    await expect(() => service.findOne('session-id')).rejects.toThrow(
      SessionNotFoundError,
    );

    expect(shPrismaMock.whereUnique).toHaveBeenCalledExactlyOnceWith({
      id: 'session-id',
    });
  });
});

describe('update', () => {
  it('should return the updated session and recalculate trainingLoad when duration and intensity change', async () => {
    const existingSession = {
      ...sessionFixture,
      id: 'session-id',
      durationMinutes: 45,
      intensity: 4,
    };
    const updatedSession = {
      ...existingSession,
      durationMinutes: 50,
      intensity: 3,
      trainingLoad: 150,
    };
    shPrismaMock.first.mockResolvedValueOnce(existingSession);
    shPrismaMock.update.mockResolvedValueOnce(updatedSession);
    shPrismaMock.aggregate.mockResolvedValueOnce({ volume: 60 });

    const result = await service.update('session-id', {
      durationMinutes: 50,
      intensity: 3,
    });

    expect(result).toBe(updatedSession);
    expect(shPrismaMock.update).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        durationMinutes: 50,
        intensity: 3,
        trainingLoad: 150,
      }),
    );
  });

  it('should throw SessionNotFoundError when no session matches the Id', async () => {
    shPrismaMock.first.mockResolvedValueOnce(null);

    await expect(() =>
      service.update('session-id', { notes: 'Updated notes' }),
    ).rejects.toThrow(SessionNotFoundError);

    expect(shPrismaMock.update).not.toHaveBeenCalled();
  });

  it('should throw SessionInFutureError and not update the session when performedAt exceeds the future tolerance', async () => {
    shPrismaMock.first.mockResolvedValueOnce({
      ...sessionFixture,
      id: 'session-id',
    });

    await expect(() =>
      service.update('session-id', {
        performedAt: new Date(Date.now() + 6 * 60 * 1000),
      }),
    ).rejects.toThrow(SessionInFutureError);

    expect(shPrismaMock.update).not.toHaveBeenCalled();
  });

  it('should throw SessionExceedsDailyVolumeError when the updated duration exceeds the daily limit', async () => {
    shPrismaMock.first.mockResolvedValueOnce({
      ...sessionFixture,
      id: 'session-id',
    });
    shPrismaMock.aggregate.mockResolvedValueOnce({ volume: 260 });

    await expect(() =>
      service.update('session-id', { durationMinutes: 45 }),
    ).rejects.toThrow(SessionExceedsDailyVolumeError);

    expect(shPrismaMock.update).not.toHaveBeenCalled();
  });

  it('should throw SessionPhysiologicalIncoherenceError when intensity is 5 and duration exceeds 90 minutes', async () => {
    shPrismaMock.first.mockResolvedValueOnce({
      ...sessionFixture,
      id: 'session-id',
    });
    shPrismaMock.aggregate.mockResolvedValueOnce({ volume: 0 });

    await expect(() =>
      service.update('session-id', { durationMinutes: 91, intensity: 5 }),
    ).rejects.toThrow(SessionPhysiologicalIncoherenceError);

    expect(shPrismaMock.update).not.toHaveBeenCalled();
  });

  it('should throw SessionTooOldForMutationError in attempt to update an old session performed more than 7 days ago', async () => {
    const expectedError = new SessionTooOldForMutationError('UPDATE');

    shPrismaMock.first.mockResolvedValueOnce({
      ...sessionFixture,
      id: 'session-id',
      trainingLoad: 75,
      performedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
    });

    await expect(() =>
      service.update('session-id', {
        notes: 'Updated Notes',
      }),
    ).rejects.toThrow(expect.objectContaining(expectedError));
  });
});

describe('remove', () => {
  it('should remove persisted session from database', async () => {
    shPrismaMock.first.mockResolvedValueOnce(sessionFixture);

    await service.remove('session-id');

    expect(shPrismaMock.delete).toHaveBeenCalledOnce();
  });

  it('should throw SessionNotFoundError when no session matches the Id', async () => {
    shPrismaMock.first.mockResolvedValueOnce(null);

    await expect(() => service.remove('session-id')).rejects.toThrow(
      SessionNotFoundError,
    );

    expect(shPrismaMock.delete).not.toHaveBeenCalled();
  });

  it('should throw SessionTooOldForMutationError in attempt to delete an old session performed more than 7 days ago', async () => {
    const expectedError = new SessionTooOldForMutationError('DELETE');

    shPrismaMock.first.mockResolvedValueOnce({
      ...sessionFixture,
      id: 'session-id',
      trainingLoad: 75,
      performedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
    });

    await expect(() => service.remove('session-id')).rejects.toThrow(
      expect.objectContaining(expectedError),
    );
  });
});
