import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { db } from '../prisma/db.js';
import { SessionsModule } from './sessions.module.js';
import request from 'supertest';

let app: INestApplication;

beforeAll(async () => {
  const module = await Test.createTestingModule({
    imports: [SessionsModule],
  }).compile();

  app = module.createNestApplication();
  await app.init();
});

beforeEach(async () => {
  await db.orm.public.Session.where({}).deleteAll();
});

describe('POST /sessions', () => {
  it('', () => {});
});

afterAll(async () => {
  await app.close();
});
