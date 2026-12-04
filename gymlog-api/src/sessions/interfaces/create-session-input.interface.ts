import { CreateSessionDto } from '../dtos/create-session.dto.js';

export interface CreateSessionInput extends CreateSessionDto {
  trainingLoad: number;
}
