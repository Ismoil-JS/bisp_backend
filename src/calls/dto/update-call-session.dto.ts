import { IsOptional, IsString, IsDateString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateCallSessionDto {
  @ApiPropertyOptional({ example: 'completed', description: 'Call session status' })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ example: '2026-02-14T10:00:00Z', description: 'Call start time (ISO date string)' })
  @IsOptional()
  @IsDateString()
  startTime?: string;

  @ApiPropertyOptional({ example: '2026-02-14T10:30:00Z', description: 'Call end time (ISO date string)' })
  @IsOptional()
  @IsDateString()
  endTime?: string;
}
