import { randomUUID } from 'node:crypto';
import { Session } from '../../dtos/session.dto.js';
import { createSessionFixture } from './create-session.fixture.js';

export const sessionFixture: Session = {
  ...createSessionFixture,
  id: randomUUID(),
  trainingLoad: 50,
  createdAt: new Date(),
};
