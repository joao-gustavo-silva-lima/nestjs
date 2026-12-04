import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { CreateSessionDto } from './dtos/create-session.dto.js';
import { CreateSessionInput } from './interfaces/create-session-input.interface.js';
import { SessionsRepository } from './sessions.repository.js';

@Injectable()
export class SessionsService {
  constructor(private sessionsRepository: SessionsRepository) {}

  create(createSessionDto: CreateSessionDto) {
    const { intensity, durationMinutes, performedAt } = createSessionDto;

    this.preventFuturePerformanceDate(performedAt);
    //prevent daily volume limit from being exceeded

    const trainingLoad = this.calculateTrainingLoad(intensity, durationMinutes);
    const input: CreateSessionInput = {
      ...createSessionDto,
      trainingLoad,
    };

    try {
      return this.sessionsRepository.create(input);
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

  private preventFuturePerformanceDate(date: Date) {
    const now = new Date().getTime();
    const parsedTime = date.getTime();
    const timeDifference = parsedTime - now;
    const toleranceTime = 5 * 60 * 1000;

    if (timeDifference > toleranceTime) {
      throw new UnprocessableEntityException(
        'performedAt must not be in the future.',
      );
    }
  }
}
