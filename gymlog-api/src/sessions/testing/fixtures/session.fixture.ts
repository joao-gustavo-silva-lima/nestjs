import { Session } from '../../dtos/session.dto.js';
import { createSessionFixture } from './create-session.fixture.js';

export const sessionFixture: Session = {
  ...createSessionFixture,
  id: expect.any(String),
  trainingLoad: expect.any(Number),
  createdAt: expect.any(Date),
};
