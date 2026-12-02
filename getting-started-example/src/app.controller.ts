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

@Controller('api/v1/cats')
export class AppController {
  @Post()
  create(@Body() createCatDto: CreateCatDto) {
    return 'This action creates a new cat.';
  }

  @Get()
  findAll(@Query() query: FindAllQuery) {
    return `This action returns all the cats (limit: ${query.limit} items).`;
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
