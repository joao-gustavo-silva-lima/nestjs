import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateSessionDto } from './dtos/create-session.dto.js';
import { Modality, Session } from './dtos/session.dto.js';
import { SessionsRepository } from './sessions.repository.js';
import { SessionsService } from './sessions.service.js';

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
          create: vi.fn(),
          where: vi.fn().mockReturnThis(),
          aggregate: vi.fn(),
        },
      },
    },
  },
};

describe('create', () => {
  let service: SessionsService;

  beforeEach(async () => {
    vi.restoreAllMocks();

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

  it('should return a Session object when the input data is valid and is created/persisted in database', async () => {
    const mockedPrismaCreate = prismaMock.db.orm.public.Session.create;
    const mockedPrismaAggregate = prismaMock.db.orm.public.Session.aggregate;

    mockedPrismaCreate.mockResolvedValue(sessionMock);
    mockedPrismaAggregate.mockResolvedValue({ total: null });

    const result = await service.create(createSessionDtoMock)!;

    expect(mockedPrismaCreate).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining(createSessionDtoMock),
    );
    expect(result).toBe(sessionMock);
  });

  it('should throw 422 and not register session when performedAt is a date in future exceeding the tolerance of 5 minutes', () => {
    const createFutureSessionDtoMock = {
      ...createSessionDtoMock,
      performedAt: new Date(Date.now() + 6 * 60 * 1000),
    } satisfies CreateSessionDto;

    expect(() => service.create(createFutureSessionDtoMock)).toThrow(
      expect.objectContaining({
        status: 422,
        message: 'performedAt must not be in the future.',
      }),
    );
    expect(prismaMock.db.orm.public.Session.create).not.toHaveBeenCalled();
  });

  it('should throw 422 and not register session when durationMinutes exceeds 90 minutes while intensity is 5', () => {
    const createIncoherentSessionDtoMock = {
      ...createSessionDtoMock,
      durationMinutes: 91,
      intensity: 5,
    } satisfies CreateSessionDto;

    expect(() => service.create(createIncoherentSessionDtoMock)).toThrow(
      expect.objectContaining({
        status: 422,
        message:
          'durationMinutes must not exceed 90 minutes when intensity is 5.',
      }),
    );
    expect(prismaMock.db.orm.public.Session.create).not.toHaveBeenCalled();
  });

  it("should throw 422 when attempt to register a session fails for the case where sum of all daily sessions' durationMinutes exceeds the limit of 300", () => {
    const mockedPrismaAggregate = prismaMock.db.orm.public.Session.aggregate;

    mockedPrismaAggregate.mockResolvedValue({
      total: 301,
    });

    expect(() => service.create(createSessionDtoMock)).toThrow(
      expect.objectContaining({
        status: 422,
        message:
          "The sum of all daily sessions' durantionMinutes must not exceed 300 minutes",
      }),
    );
  });
});
