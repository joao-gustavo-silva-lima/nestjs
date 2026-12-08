import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { configureApp } from '../common/config/configure-app.js';
import { db } from '../prisma/db.js';
import { QuerySessionsParamsDto } from './dtos/query-sessions.dto.js';
import { UpdateSessionDto } from './dtos/update-session.dto.js';
import { SessionsModule } from './sessions.module.js';
import { createSessionInputFixture } from './testing/fixtures/create-session-input.fixture.js';
import { createSessionFixture } from './testing/fixtures/create-session.fixture.js';
import { sessionResponseFixture } from './testing/fixtures/session-response.fixture.js';
import { sessionFixture } from './testing/fixtures/session.fixture.js';
import { SessionTooOldForMutationError } from './errors/domain/session-too-old-for-mutation.error.js';

let app: INestApplication;

beforeAll(async () => {
  const module = await Test.createTestingModule({
    imports: [SessionsModule],
  }).compile();

  app = module.createNestApplication();

  configureApp(app);

  await app.init();
});

beforeEach(async () => {
  await db.orm.public.Session.where({}).deleteAll();
});

describe('POST /sessions', () => {
  it('should persist the session data and respond with the session object', async () => {
    const response = await request(app.getHttpServer())
      .post('/sessions')
      .set('x-api-key', process.env.API_KEY!)
      .set('Content-Type', 'application/json')
      .send(createSessionFixture);

    expect(response.status).toBe(201);
    expect(response.body).toStrictEqual(sessionResponseFixture);

    const persistedData = await db.orm.public.Session.whereUnique({
      id: response.body.id,
    }).first();

    expect(persistedData).not.toBeNull();
    expect(persistedData).toStrictEqual(sessionFixture);
  });

  it('should respond with 422 when performedAt exceeds the future tolerance', async () => {
    const response = await request(app.getHttpServer())
      .post('/sessions')
      .set('x-api-key', process.env.API_KEY!)
      .send({
        ...createSessionFixture,
        performedAt: new Date(Date.now() + 6 * 60 * 1000).toISOString(),
      });

    expect(response.status).toBe(422);
    expect(response.body.message).toBe(
      'performedAt must not be in the future.',
    );
  });

  it('should respond with 422 when the daily volume limit is exceeded', async () => {
    await db.orm.public.Session.createAll(
      Array.from({ length: 2 }, () => ({
        ...createSessionInputFixture,
        durationMinutes: 130,
        trainingLoad: 520,
      })),
    );

    const response = await request(app.getHttpServer())
      .post('/sessions')
      .set('x-api-key', process.env.API_KEY!)
      .send(createSessionFixture);

    expect(response.status).toBe(422);
    expect(response.body.message).toBe(
      "The sum of all daily sessions' durantionMinutes must not exceed 300 minutes",
    );
  });

  it('should respond with 422 when intensity 5 is combined with a duration over 90 minutes', async () => {
    const response = await request(app.getHttpServer())
      .post('/sessions')
      .set('x-api-key', process.env.API_KEY!)
      .send({
        ...createSessionFixture,
        durationMinutes: 91,
        intensity: 5,
      });

    expect(response.status).toBe(422);
    expect(response.body.message).toBe(
      'durationMinutes must not exceed 90 minutes when intensity is 5.',
    );
  });

  it('should respond with 400 when the request body contains an invalid duration', async () => {
    const response = await request(app.getHttpServer())
      .post('/sessions')
      .set('x-api-key', process.env.API_KEY!)
      .send({
        ...createSessionFixture,
        durationMinutes: 9,
      });

    expect(response.status).toBe(400);
  });
});

describe('GET /sessions', () => {
  it('should filter sessions by modality and return the paginated result', async () => {
    await db.orm.public.Session.createAll(
      Array.from({ length: 10 }, () => createSessionInputFixture),
    );

    const queryParams: QuerySessionsParamsDto = {
      modality: createSessionInputFixture.modality,
      limit: 3,
      page: 2,
    };

    const response = await request(app.getHttpServer())
      .get(`/sessions`)
      .set('x-api-key', process.env.API_KEY!)
      .query(queryParams);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      data: expect.arrayContaining([sessionResponseFixture]),
      meta: {
        page: queryParams.page,
        limit: queryParams.limit,
        total: 10,
      },
    });
    expect(response.body.data.length).toBeLessThanOrEqual(queryParams.limit!);
  });
});

describe('GET /sessions/:id', () => {
  it('should retrieve one session data', async () => {
    const session = await db.orm.public.Session.create(
      createSessionInputFixture,
    );

    const response = await request(app.getHttpServer())
      .get(`/sessions/${session.id}`)
      .set('x-api-key', process.env.API_KEY!);

    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual(sessionResponseFixture);
    expect(response.body.id).toBe(session.id);
  });

  it('should throw 404 when session is not found', async () => {
    const randomId = randomUUID();

    const response = await request(app.getHttpServer())
      .get(`/sessions/${randomId}`)
      .set('x-api-key', process.env.API_KEY!);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe(
      `A session with id "${randomId}" was not found.`,
    );
  });
});

describe('PATCH /sessions/:id', () => {
  it('should update the session data, recalculate trainingLoad, and persist the changes', async () => {
    const session = await db.orm.public.Session.create(
      createSessionInputFixture,
    );

    const updateSessionDto: UpdateSessionDto = {
      durationMinutes: 60,
      intensity: 3,
      notes: 'Updated session notes',
    };

    const response = await request(app.getHttpServer())
      .patch(`/sessions/${session.id}`)
      .set('Content-Type', 'application/json')
      .set('x-api-key', process.env.API_KEY!)
      .send(updateSessionDto);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      ...sessionResponseFixture,
      ...updateSessionDto,
      trainingLoad: 180,
      id: session.id,
    });

    const persistedSession = await db.orm.public.Session.whereUnique({
      id: session.id,
    }).first();

    expect(persistedSession).toMatchObject({
      ...session,
      ...updateSessionDto,
      trainingLoad: 180,
    });
  });

  it('should respond with 404 when the session does not exist', async () => {
    const id = randomUUID();

    const response = await request(app.getHttpServer())
      .patch(`/sessions/${id}`)
      .set('x-api-key', process.env.API_KEY!)
      .send({ notes: 'Updated session notes' });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe(
      `A session with id "${id}" was not found.`,
    );
  });

  it('should respond with 422 when performedAt exceeds the future tolerance', async () => {
    const session = await db.orm.public.Session.create(
      createSessionInputFixture,
    );

    const response = await request(app.getHttpServer())
      .patch(`/sessions/${session.id}`)
      .set('x-api-key', process.env.API_KEY!)
      .send({
        performedAt: new Date(Date.now() + 6 * 60 * 1000).toISOString(),
      });

    expect(response.status).toBe(422);
    expect(response.body.message).toBe(
      'performedAt must not be in the future.',
    );
  });

  it('should respond with 422 when the updated duration exceeds the daily limit', async () => {
    const session = await db.orm.public.Session.create(
      createSessionInputFixture,
    );
    await db.orm.public.Session.createAll(
      Array.from({ length: 2 }, () => ({
        ...createSessionInputFixture,
        durationMinutes: 130,
        trainingLoad: 520,
      })),
    );

    const response = await request(app.getHttpServer())
      .patch(`/sessions/${session.id}`)
      .set('x-api-key', process.env.API_KEY!)
      .send({ durationMinutes: 45 });

    expect(response.status).toBe(422);
    expect(response.body.message).toBe(
      "The sum of all daily sessions' durantionMinutes must not exceed 300 minutes",
    );
  });

  it('should respond with 422 when intensity 5 is combined with a duration over 90 minutes', async () => {
    const session = await db.orm.public.Session.create(
      createSessionInputFixture,
    );

    const response = await request(app.getHttpServer())
      .patch(`/sessions/${session.id}`)
      .set('x-api-key', process.env.API_KEY!)
      .send({ durationMinutes: 91, intensity: 5 });

    expect(response.status).toBe(422);
    expect(response.body.message).toBe(
      'durationMinutes must not exceed 90 minutes when intensity is 5.',
    );
  });

  it('should throw 422 in attempt to update an old session performed more than 7 days ago', async () => {
    const oldSession = await db.orm.public.Session.create({
      ...createSessionInputFixture,
      performedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
    });

    const response = await request(app.getHttpServer())
      .patch(`/sessions/${oldSession.id}`)
      .set('Content-Type', 'application/json')
      .set('x-api-key', process.env.API_KEY!)
      .send({ notes: 'Updated Notes' });

    expect(response.status).toBe(422);
    expect(response.body.message).toBe(
      new SessionTooOldForMutationError('UPDATE').message,
    );
  });
});

describe('DELETE /sessions/:id', () => {
  it('should delete the session and respond with no content', async () => {
    const session = await db.orm.public.Session.create(
      createSessionInputFixture,
    );

    const response = await request(app.getHttpServer())
      .delete(`/sessions/${session.id}`)
      .set('x-api-key', process.env.API_KEY!);

    expect(response.status).toBe(204);
    expect(response.text).toBe('');

    const deletedSession = await db.orm.public.Session.whereUnique({
      id: session.id,
    }).first();

    expect(deletedSession).toBeNull();
  });

  it('should respond with 404 when the session does not exist', async () => {
    const id = randomUUID();

    const response = await request(app.getHttpServer())
      .delete(`/sessions/${id}`)
      .set('x-api-key', process.env.API_KEY!);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe(
      `A session with id "${id}" was not found.`,
    );
  });

  it('should respond with 422 when the session is older than seven days', async () => {
    const oldSession = await db.orm.public.Session.create({
      ...createSessionInputFixture,
      performedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
    });

    const response = await request(app.getHttpServer())
      .delete(`/sessions/${oldSession.id}`)
      .set('x-api-key', process.env.API_KEY!);

    expect(response.status).toBe(422);
    expect(response.body.message).toBe(
      new SessionTooOldForMutationError('DELETE').message,
    );
  });
});

afterAll(async () => {
  await app.close();
});
