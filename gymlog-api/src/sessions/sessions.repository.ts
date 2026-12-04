import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateSessionInput } from './interfaces/create-session-input.interface.js';

@Injectable()
export class SessionsRepository {
  constructor(private prismaService: PrismaService) {}

  create(createSessionInput: CreateSessionInput) {
    return this.prismaService.db.orm.public.Session.create(createSessionInput);
  }
}
