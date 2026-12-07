import { CreateSessionInput } from '../../interfaces/create-session-input.interface.js';
import { createSessionFixture } from './create-session.fixture.js';

export const createSessionInputFixture: CreateSessionInput = {
  ...createSessionFixture,
  trainingLoad: 45,
};
