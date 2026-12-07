import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '../common/config/configure-app.js';
import { db } from '../prisma/db.js';
import { SessionsModule } from './sessions.module.js';
import { createSessionFixture } from './testing/fixtures/create-session.fixture.js';
import { sessionResponseFixture } from './testing/fixtures/session-response.fixture.js';
import { sessionFixture } from './testing/fixtures/session.fixture.js';
import { createSessionInputFixture } from './testing/fixtures/create-session-input.fixture.js';
import { QuerySessionsParamsDto } from './dtos/query-sessions.dto.js';
import { Session } from './dtos/session.dto.js';
import { randomUUID } from 'node:crypto';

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

    const response = await request(app.getHttpServer()).get(
      `/sessions/${session.id}`,
    );

    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual(sessionResponseFixture);
    expect(response.body.id).toBe(session.id);
  });

  it('should throw 404 when session is not found', async () => {
    const randomId = randomUUID();

    const response = await request(app.getHttpServer()).get(
      `/sessions/${randomId}`,
    );

    expect(response.status).toBe(404);
    expect(response.body.message).toBe(
      `A session with id "${randomId}" was not found.`,
    );
  });
});

afterAll(async () => {
  await app.close();
});
