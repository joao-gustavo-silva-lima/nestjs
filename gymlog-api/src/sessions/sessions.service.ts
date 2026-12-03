import {
  BadRequestException,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import { isISO8601 } from 'class-validator';
import { randomUUID } from 'node:crypto';
import { CreateSessionDto } from './dtos/create-session.dto.js';
import { Session } from './dtos/session.dto.js';

@Injectable()
export class SessionsService {
  create(createSessionDto: CreateSessionDto) {
    this.preventFuturePerformanceDate(createSessionDto.performedAt);

    const { intensity, durationMinutes } = createSessionDto;
    const trainingLoad = this.calculateTrainingLoad(intensity, durationMinutes);

    //prevent daily volume limit from being exceeded

    try {
      const session: Session = {
        ...createSessionDto,
        trainingLoad,
        id: randomUUID(),
        createdAt: new Date().toISOString(),
      }; /* database I/O occurs here */
      return session;
    } catch (error) {
      //Handle Exceptions
    }
  }

  private calculateTrainingLoad(intensity: number, duration: number) {
    if (intensity === 5 && duration > 90) {
      throw new UnprocessableEntityException(
        'durationMinutes must not exceed 90 minutes when intensity is 5.',
      );
    }

    return intensity * duration;
  }

  private preventFuturePerformanceDate(ISO: string) {
    if (!isISO8601(ISO, { strict: true })) {
      throw new Error('Expected string to be ISO8601 format.');
    }

    const now = new Date().getTime();
    const parsedTime = new Date(ISO).getTime();
    const timeDifference = parsedTime - now;
    const toleranceTime = 5 * 60 * 1000;

    if (timeDifference > toleranceTime) {
      throw new BadRequestException('performedAt must not be in the future.');
    }
  }
}
