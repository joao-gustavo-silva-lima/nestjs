import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseFilters,
} from '@nestjs/common';
import { CreateSessionDto } from './dtos/create-session.dto.js';
import { QuerySessionsParamsDto } from './dtos/query-sessions.dto.js';
import { UpdateSessionDto } from './dtos/update-session.dto.js';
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

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.sessionsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateSessionDto: UpdateSessionDto,
  ) {
    return this.sessionsService.update(id, updateSessionDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.sessionsService.remove(id);
  }
}
