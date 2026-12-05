import {
  Injectable,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { CreateSessionDto } from './dtos/create-session.dto.js';
import { CreateSessionInput } from './interfaces/create-session-input.interface.js';
import { SessionsRepository } from './sessions.repository.js';

@Injectable()
export class SessionsService {
  constructor(private sessionsRepository: SessionsRepository) {}

  async create(createSessionDto: CreateSessionDto) {
    const { intensity, durationMinutes, performedAt } = createSessionDto;

    this.preventFuturePerformanceDate(performedAt);
    await this.applyDailyVolumeConstraint(performedAt, durationMinutes);

    const trainingLoad = this.calculateTrainingLoad(intensity, durationMinutes);
    const input: CreateSessionInput = {
      ...createSessionDto,
      trainingLoad,
    };

    try {
      return await this.sessionsRepository.create(input);
    } catch (error) {
      throw new ServiceUnavailableException(
        'The internal database presented an error and the session registration could not succeed.',
      );
    }
  }

  private preventFuturePerformanceDate(date: Date) {
    const now = new Date().getTime();
    const parsedTime = date.getTime();
    const toleranceTime = 5 * 60 * 1000;
    const timeDifference = parsedTime - now;

    if (timeDifference > toleranceTime) {
      throw new UnprocessableEntityException(
        'performedAt must not be in the future.',
      );
    }
  }

  private async applyDailyVolumeConstraint(
    date: Date,
    durationMinutes: number,
    exceptId?: string,
  ) {
    const currentVolume = await this.sessionsRepository.findDailyVolume(
      date,
      exceptId,
    );
    const newVolume = (currentVolume ?? 0) + durationMinutes;

    if (newVolume > 300) {
      throw new UnprocessableEntityException(
        "The sum of all daily sessions' durantionMinutes must not exceed 300 minutes",
      );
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
}
