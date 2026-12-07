import { sessionFixture } from './session.fixture.js';

export const sessionResponseFixture = {
  ...sessionFixture,
  performedAt: expect.any(String),
  createdAt: expect.any(String),
};
