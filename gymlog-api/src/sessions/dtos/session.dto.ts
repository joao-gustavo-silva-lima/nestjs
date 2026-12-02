import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsISO8601,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

enum MODALITY {
  BOXING,
  STRENGTH,
  CARDIO,
  MOBILITY,
}

export class Session {
  @IsUUID()
  readonly id: string;

  @IsEnum(MODALITY)
  readonly modality: MODALITY;

  @IsInt()
  @Min(10)
  @Max(240)
  readonly durationMinutes: number;

  @IsInt()
  @Min(1)
  @Max(5)
  readonly intensity: number;

  @IsNumber()
  readonly trainingLoad: number;

  @IsISO8601()
  readonly performedAt: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : null))
  readonly notes: string | null;

  @IsISO8601()
  readonly createdAt: string;
}
