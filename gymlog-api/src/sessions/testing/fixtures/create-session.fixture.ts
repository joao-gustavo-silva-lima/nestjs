import { CreateSessionDto } from '../../dtos/create-session.dto.js';
import { Modality } from '../../dtos/session.dto.js';

export const createSessionFixture: CreateSessionDto = {
  modality: Modality.BOXING,
  durationMinutes: 45,
  intensity: 4,
  performedAt: new Date(),
  notes: '6 rounds de saco pesado + corda',
};
