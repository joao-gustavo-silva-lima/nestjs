import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { Modality } from './session.dto.js';
import { Transform } from 'class-transformer';

export class QuerySessionsParamsDto {
  @IsOptional()
  @IsEnum(Modality)
  readonly modality?: Modality;

  @Transform(({ value }) => (value === undefined ? 1 : Number(value)))
  @IsOptional()
  @IsInt()
  @Min(1)
  readonly page: number = 1;

  @Transform(({ value }) => (value === undefined ? 10 : Number(value)))
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  readonly limit: number = 10;
}
