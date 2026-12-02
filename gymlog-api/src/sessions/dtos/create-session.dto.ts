import { OmitType } from '@nestjs/mapped-types';
import { Session } from './session.dto.js';

export class CreateSessionDto extends OmitType(Session, [
  'id',
  'trainingLoad',
  'createdAt',
]) {}
