import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateSessionDto } from './dtos/create-session.dto.js';
import { Modality, Session } from './dtos/session.dto.js';
import { SessionsRepository } from './sessions.repository.js';
import { SessionsService } from './sessions.service.js';
import { QuerySessionsParamsDto } from './dtos/query-sessions.dto.js';

const createSessionDtoMock: CreateSessionDto = {
  modality: Modality.BOXING,
  durationMinutes: 45,
  intensity: 4,
  performedAt: new Date(),
  notes: '6 rounds de saco pesado + corda',
};

const sessionMock: Session = {
  ...createSessionDtoMock,
  id: randomUUID(),
  trainingLoad: 50,
  createdAt: new Date(),
};

const prismaMock = {
  db: {
    orm: {
      public: {
        Session: {
          all: vi.fn().mockReturnThis(),
          limit: vi.fn().mockReturnThis(),
          where: vi.fn().mockReturnThis(),
          create: vi.fn().mockReturnThis(),
          cursor: vi.fn().mockReturnThis(),
          orderBy: vi.fn().mockReturnThis(),
          aggregate: vi.fn().mockReturnThis(),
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
    shPrismaMock.create.mockResolvedValueOnce(sessionMock);
    shPrismaMock.aggregate.mockResolvedValueOnce({ volume: null });

    const result = await service.create(createSessionDtoMock)!;

    expect(shPrismaMock.create).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining(createSessionDtoMock),
    );
    expect(result).toBe(sessionMock);
  });

  it('should throw 422 and not register session when performedAt is a date in future exceeding the tolerance of 5 minutes.', async () => {
    const createFutureSessionDtoMock: CreateSessionDto = {
      ...createSessionDtoMock,
      performedAt: new Date(Date.now() + 6 * 60 * 1000),
    };

    await expect(() =>
      service.create(createFutureSessionDtoMock),
    ).rejects.toThrow(
      expect.objectContaining({
        status: 422,
        message: 'performedAt must not be in the future.',
      }),
    );
    expect(shPrismaMock.create).not.toHaveBeenCalled();
  });

  it('should throw 422 and not register session when durationMinutes exceeds 90 minutes while intensity is 5.', async () => {
    const createIncoherentSessionDtoMock: CreateSessionDto = {
      ...createSessionDtoMock,
      durationMinutes: 91,
      intensity: 5,
    };

    shPrismaMock.aggregate.mockResolvedValueOnce({ volume: null });

    await expect(() =>
      service.create(createIncoherentSessionDtoMock),
    ).rejects.toThrow(
      expect.objectContaining({
        status: 422,
        message:
          'durationMinutes must not exceed 90 minutes when intensity is 5.',
      }),
    );
    expect(shPrismaMock.create).not.toHaveBeenCalled();
  });

  it("should throw 422 when attempt to register a session fails for the case where sum of all daily sessions' durationMinutes exceeds the limit of 300.", async () => {
    shPrismaMock.aggregate.mockResolvedValueOnce({ volume: 301 });

    await expect(() => service.create(createSessionDtoMock)).rejects.toThrow(
      expect.objectContaining({
        status: 422,
        message:
          "The sum of all daily sessions' durantionMinutes must not exceed 300 minutes",
      }),
    );
    expect(shPrismaMock.create).not.toHaveBeenCalled();
  });

  it('should throw 503 when database throws an unhandled exception attempt to register a session.', async () => {
    shPrismaMock.aggregate.mockResolvedValueOnce({ volume: null });
    shPrismaMock.create.mockRejectedValueOnce(
      new Error('DATABASE_UNHANDLED_EXCEPTION'),
    );

    await expect(() => service.create(createSessionDtoMock)).rejects.toThrow(
      expect.objectContaining({
        status: 503,
        message:
          'The internal database presented an error and the session registration could not succeed.',
      }),
    );
    expect(shPrismaMock.create).toHaveBeenCalledOnce();
  });
});

describe('findAll', () => {
  it('should return all sessions delegating the query params DTO to the repository', async () => {
    shPrismaMock.all.mockResolvedValue([sessionMock, sessionMock, sessionMock]);

    const queryParams: QuerySessionsParamsDto = {
      modality: sessionMock.modality,
      limit: 10,
      page: 7,
    };
    const result = await service.findAll(queryParams);

    expect(Array.isArray(result)).toBeTruthy();
    expect(result).toContain(sessionMock);
    expect(shPrismaMock.where).toHaveBeenCalledWith(
      expect.objectContaining({
        modality: queryParams.modality,
      }),
    );
    expect(shPrismaMock.limit).toHaveBeenCalledWith(queryParams.limit);

    shPrismaMock.all.mockReset();
  });
});
