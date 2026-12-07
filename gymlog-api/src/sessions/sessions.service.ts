import { Injectable } from '@nestjs/common';
import { CreateSessionDto } from './dtos/create-session.dto.js';
import { QuerySessionsParamsDto } from './dtos/query-sessions.dto.js';
import { SessionExceedsDailyVolumeError } from './errors/domain/session-exceeds-daily-volume.error.js';
import { SessionInFutureError } from './errors/domain/session-in-future.error.js';
import { SessionNotFoundError } from './errors/domain/session-not-found.error.js';
import { SessionPhysiologicalIncoherenceError } from './errors/domain/session-physiological-incoherence.error.js';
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

    return this.sessionsRepository.create(input);
  }

  async findAll(querySessionsDto: QuerySessionsParamsDto) {
    return this.sessionsRepository.findAll(querySessionsDto);
  }

  async findOne(id: string) {
    const session = await this.sessionsRepository.findOne(id);

    if (session === null) {
      throw new SessionNotFoundError(id);
    }

    return session;
  }

  private preventFuturePerformanceDate(date: Date) {
    const now = new Date().getTime();
    const parsedTime = date.getTime();
    const toleranceTime = 5 * 60 * 1000;
    const timeDifference = parsedTime - now;

    if (timeDifference > toleranceTime) {
      throw new SessionInFutureError();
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
      throw new SessionExceedsDailyVolumeError();
    }
  }

  private calculateTrainingLoad(intensity: number, duration: number) {
    if (intensity === 5 && duration > 90) {
      throw new SessionPhysiologicalIncoherenceError();
    }

    return intensity * duration;
  }
}
