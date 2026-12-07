import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateSessionInput } from './interfaces/create-session-input.interface.js';
import { and } from '@prisma/orm-family-sql/orm-client';
import { QuerySessionsFilter } from './interfaces/query-sessions-filter.interface.js';
import { UpdateSessionInput } from './interfaces/update-session-input.interface.js';

@Injectable()
export class SessionsRepository {
  constructor(private prismaService: PrismaService) {}

  create(createSessionInput: CreateSessionInput) {
    return this.prismaService.db.orm.public.Session.create(createSessionInput);
  }

  async findAll({ modality, page, limit }: QuerySessionsFilter) {
    const all = await this.prismaService.db.orm.public.Session.where({
      ...(modality ? { modality } : {}),
    })
      .orderBy(({ createdAt }) => createdAt.desc())
      .orderBy(({ id }) => id.desc())
      .offset(limit * (page - 1))
      .limit(limit)
      .all();

    const { total } = await this.prismaService.db.orm.public.Session.where({
      ...(modality ? { modality } : {}),
    }).aggregate((s) => ({ total: s.count() }));

    return {
      data: all,
      meta: {
        page,
        limit,
        total,
      },
    };
  }

  findOne(id: string) {
    return this.prismaService.db.orm.public.Session.whereUnique({ id }).first();
  }

  update(id: string, updateSessionInput: UpdateSessionInput) {
    return this.prismaService.db.orm.public.Session.whereUnique({ id }).update(
      updateSessionInput,
    );
  }

  async remove(id: string) {
    await this.prismaService.db.orm.public.Session.whereUnique({ id }).delete();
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
