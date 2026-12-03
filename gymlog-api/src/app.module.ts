import { Module } from '@nestjs/common';
import { SessionsModule } from './sessions/sessions.module.js';
import { PrismaService } from './prisma/prisma.service.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [SessionsModule, PrismaModule],
  providers: [PrismaService],
})
export class AppModule {}
