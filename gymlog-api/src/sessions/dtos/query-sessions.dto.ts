import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { Modality } from './session.dto.js';

export class QuerySessionsParamsDto {
  @IsOptional()
  @IsEnum(Modality)
  readonly modality?: Modality;

  @IsOptional()
  @IsInt()
  @Min(1)
  readonly page: number = 1;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  readonly limit: number = 10;
}
