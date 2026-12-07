import { Injectable } from '@nestjs/common';
import { CreateSessionDto } from './dtos/create-session.dto.js';
import { QuerySessionsParamsDto } from './dtos/query-sessions.dto.js';
import { SessionExceedsDailyVolumeError } from './errors/domain/session-exceeds-daily-volume.error.js';
import { SessionInFutureError } from './errors/domain/session-in-future.error.js';
import { SessionNotFoundError } from './errors/domain/session-not-found.error.js';
import { SessionPhysiologicalIncoherenceError } from './errors/domain/session-physiological-incoherence.error.js';
import { CreateSessionInput } from './interfaces/create-session-input.interface.js';
import { SessionsRepository } from './sessions.repository.js';
import { UpdateSessionDto } from './dtos/update-session.dto.js';
import { UpdateSessionInput } from './interfaces/update-session-input.interface.js';
import { SessionTooOldForMutationError } from './errors/domain/session-too-old-for-mutation.error.js';

@Injectable()
export class SessionsService {
  constructor(private sessionsRepository: SessionsRepository) {}

  async create(createSessionDto: CreateSessionDto) {
    const { intensity, durationMinutes, performedAt } = createSessionDto;

    this.applyFutureDateConstraint(performedAt);
    await this.applyDailyVolumeConstraint(performedAt, durationMinutes);

    const trainingLoad = this.calculateTrainingLoad(intensity, durationMinutes);
    const input: CreateSessionInput = {
      ...createSessionDto,
      trainingLoad,
    };

    return this.sessionsRepository.create(input);
  }

  findAll(querySessionsDto: QuerySessionsParamsDto) {
    return this.sessionsRepository.findAll(querySessionsDto);
  }

  async findOne(id: string) {
    const session = await this.sessionsRepository.findOne(id);

    if (session === null) {
      throw new SessionNotFoundError(id);
    }

    return session;
  }

  async update(id: string, updateSessionDto: UpdateSessionDto) {
    const session = await this.findOne(id);

    this.applyOldMutationConstraint('UPDATE', session.performedAt);

    if (session.performedAt)
      if (updateSessionDto.performedAt) {
        this.applyFutureDateConstraint(updateSessionDto.performedAt);
      }

    if (updateSessionDto.durationMinutes) {
      await this.applyDailyVolumeConstraint(
        updateSessionDto.performedAt ?? session.performedAt,
        updateSessionDto.durationMinutes,
        session.id,
      );
    }

    let trainingLoad: number | undefined = undefined;

    if (updateSessionDto.durationMinutes || updateSessionDto.intensity) {
      trainingLoad = this.calculateTrainingLoad(
        updateSessionDto.intensity ?? session.intensity,
        updateSessionDto.durationMinutes ?? session.durationMinutes,
      );
    }

    const input: UpdateSessionInput = {
      ...updateSessionDto,
      ...(trainingLoad ? { trainingLoad } : {}),
    };

    return this.sessionsRepository.update(id, input);
  }

  async remove(id: string) {
    const { performedAt } = await this.findOne(id);

    this.applyOldMutationConstraint('DELETE', performedAt);
    await this.sessionsRepository.remove(id);
  }

  private applyFutureDateConstraint(date: Date) {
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

  private applyOldMutationConstraint(
    mutation: 'UPDATE' | 'DELETE',
    performedAt: Date,
  ) {
    if (
      performedAt.getTime() <
      new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).getTime()
    ) {
      throw new SessionTooOldForMutationError(mutation);
    }
  }

  private calculateTrainingLoad(intensity: number, duration: number) {
    if (intensity === 5 && duration > 90) {
      throw new SessionPhysiologicalIncoherenceError();
    }

    return intensity * duration;
  }
}
