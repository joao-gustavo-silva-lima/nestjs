import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CreateCatDto, FindAllQuery, UpdateCatDto } from './app.dtos.js';
import { AppService } from './app.service.js';
import { Cat } from './app.interfaces.js';

@Controller('api/v1/cats')
export class AppController {
  constructor(private appService: AppService) {}

  @Post()
  async create(@Body() createCatDto: CreateCatDto) {
    this.appService.create(createCatDto);
  }

  @Get()
  async findAll(@Query() query: FindAllQuery): Promise<Cat[]> {
    return this.appService.findAll();
  }

  @Get('/:id')
  findOne(@Param('id') id: string) {
    return `This action returns a #${id} cat.`;
  }

  @Patch('/:id')
  update(@Param('id') id: string, @Body() updateCatDto: UpdateCatDto) {
    return `This action updates a #${id} cat.`;
  }

  @Delete('/:id')
  remove(@Param('id') id: string) {
    return `This action removes a #${id} cat.`;
  }
}
