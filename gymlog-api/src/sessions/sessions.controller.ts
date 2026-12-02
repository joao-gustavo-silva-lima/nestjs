import { Controller } from '@nestjs/common';
import { SessionsService } from './sessions.service.js';

@Controller('sessions')
export class SessionsController {
  constructor(private sessionsService: SessionsService) {}
}
