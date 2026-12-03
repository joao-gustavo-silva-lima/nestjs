import { CreateSessionDto } from './dtos/create-session.dto.js';
import { Modality, Session } from './dtos/session.dto.js';
import { SessionsService } from './sessions.service.js';

const createSessionDto = {
  modality: Modality.BOXING,
  durationMinutes: 45,
  intensity: 4,
  performedAt: '2026-12-02T19:53:09.646Z',
  notes: '6 rounds de saco pesado + corda',
} satisfies CreateSessionDto;

describe('create', () => {
  const sessionService = new SessionsService();

  it('should return a Session object when the input data is valid', () => {
    const session = sessionService.create(createSessionDto)!;
    const { id, trainingLoad, createdAt, ...subSetSession } = session;

    expect(session).toMatchObject({
      ...Session.prototype,
    });
    expect(subSetSession).toStrictEqual(createSessionDto);
  });

  it('should throw 422 when performedAt is a date in future exceeding the tolerance of 5 minutes', () => {
    const createFutureSessionDto = {
      ...createSessionDto,
      performedAt: new Date(Date.now() + 6 * 60 * 1000).toISOString(),
    } satisfies CreateSessionDto;

    expect(() => sessionService.create(createFutureSessionDto)).toThrow(
      expect.objectContaining({
        status: 422,
        message: 'performedAt must not be in the future.',
      }),
    );
  });

  it('should throw 422 when durationMinutes exceeds 90 minutes while intensity is 5', () => {
    const createIncoherentSessionDto = {
      ...createSessionDto,
      durationMinutes: 91,
      intensity: 5,
    } satisfies CreateSessionDto;

    expect(() => sessionService.create(createIncoherentSessionDto)).toThrow(
      expect.objectContaining({
        status: 422,
        message:
          'durationMinutes must not exceed 90 minutes when intensity is 5.',
      }),
    );
  });
});
