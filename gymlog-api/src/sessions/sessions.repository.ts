import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateSessionInput } from './interfaces/create-session-input.interface.js';
import { and } from '@prisma/orm-family-sql/orm-client';

@Injectable()
export class SessionsRepository {
  constructor(private prismaService: PrismaService) {}

  create(createSessionInput: CreateSessionInput) {
    return this.prismaService.db.orm.public.Session.create(createSessionInput);
  }

  async findDailyVolume(date: Date, exceptId?: string) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const nextDay = new Date(startOfDay);
    nextDay.setDate(nextDay.getDate() + 1);

    const { volume } = await this.prismaService.db.orm.public.Session.where(
      ({ id, performedAt }) =>
        and(
          ...(exceptId ? [id.neq(exceptId)] : []),
          performedAt.gte(startOfDay),
          performedAt.lt(nextDay),
        ),
    ).aggregate((agg) => ({
      volume: agg.sum('durationMinutes'),
    }));

    return volume ?? 0;
  }
}
