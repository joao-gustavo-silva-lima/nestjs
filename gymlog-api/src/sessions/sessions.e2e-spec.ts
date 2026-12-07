import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '../common/config/configure-app.js';
import { db } from '../prisma/db.js';
import { SessionsModule } from './sessions.module.js';
import { createSessionFixture } from './testing/fixtures/create-session.fixture.js';
import { sessionResponseFixture } from './testing/fixtures/session-response.fixture.js';
import { sessionFixture } from './testing/fixtures/session.fixture.js';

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

afterAll(async () => {
  await app.close();
});
