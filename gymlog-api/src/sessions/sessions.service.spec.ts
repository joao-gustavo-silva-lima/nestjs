import { Test } from '@nestjs/testing';
import { PrismaModule } from '../prisma/prisma.module.js';
import { CreateSessionDto } from './dtos/create-session.dto.js';
import { Modality, Session } from './dtos/session.dto.js';
import { SessionsRepository } from './sessions.repository.js';
import { SessionsService } from './sessions.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { randomUUID } from 'node:crypto';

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

  it('should return a Session object when the input data is valid and is created/persisted in database', () => {
    const mockedPrismaCreate = prismaMock.db.orm.public.Session.create;

    mockedPrismaCreate.mockResolvedValue(sessionMock);

    const result = service.create(createSessionDtoMock)!;

    expect(mockedPrismaCreate).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining(createSessionDtoMock),
    );
    expect(result).toBe(sessionMock);
  });

  it('should throw 422 when performedAt is a date in future exceeding the tolerance of 5 minutes', () => {
    const createFutureSessionDto = {
      ...createSessionDtoMock,
      performedAt: new Date(Date.now() + 6 * 60 * 1000),
    } satisfies CreateSessionDto;

    expect(() => service.create(createFutureSessionDto)).toThrow(
      expect.objectContaining({
        status: 422,
        message: 'performedAt must not be in the future.',
      }),
    );
  });

  it('should throw 422 when durationMinutes exceeds 90 minutes while intensity is 5', () => {
    const createIncoherentSessionDto = {
      ...createSessionDtoMock,
      durationMinutes: 91,
      intensity: 5,
    } satisfies CreateSessionDto;

    expect(() => service.create(createIncoherentSessionDto)).toThrow(
      expect.objectContaining({
        status: 422,
        message:
          'durationMinutes must not exceed 90 minutes when intensity is 5.',
      }),
    );
  });
});
