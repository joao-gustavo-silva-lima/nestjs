import { Body, Controller, Get, Post, Query, UseFilters } from '@nestjs/common';
import { CreateSessionDto } from './dtos/create-session.dto.js';
import { QuerySessionsParamsDto } from './dtos/query-sessions.dto.js';
import { SessionsExceptionFilter } from './filters/sessions-exception.filter.js';
import { SessionsService } from './sessions.service.js';

@UseFilters(SessionsExceptionFilter)
@Controller('sessions')
export class SessionsController {
  constructor(private sessionsService: SessionsService) {}

  @Post()
  create(@Body() createSessionDto: CreateSessionDto) {
    return this.sessionsService.create(createSessionDto);
  }

  @Get()
  findAll(@Query() querySessionsParamsDto: QuerySessionsParamsDto) {
    return this.sessionsService.findAll(querySessionsParamsDto);
  }
}
