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

export enum Modality {
  BOXING = 'BOXING',
  STRENGTH = 'STRENGTH',
  CARDIO = 'CARDIO',
  MOBILITY = 'MOBILITY',
}

export class Session {
  @IsUUID()
  readonly id: string;

  @IsEnum(Modality)
  readonly modality: Modality;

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

  @IsISO8601({ strict: true })
  @Transform(({ value }) => new Date(value))
  readonly performedAt: Date;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : null))
  readonly notes: string | null;

  @IsISO8601()
  readonly createdAt: Date;
}
