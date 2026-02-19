import { IsOptional, IsInt, IsDateString, IsBoolean, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateAvailabilityDto {
  @ApiPropertyOptional({ example: 1, description: 'Day of week (0=Sunday, 1=Monday, ..., 6=Saturday)', minimum: 0, maximum: 6 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(6)
  dayOfWeek?: number;

  @ApiPropertyOptional({ example: '2026-02-14T09:00:00Z', description: 'Start time (ISO date string)' })
  @IsOptional()
  @IsDateString()
  startTime?: string;

  @ApiPropertyOptional({ example: '2026-02-14T17:00:00Z', description: 'End time (ISO date string)' })
  @IsOptional()
  @IsDateString()
  endTime?: string;

  @ApiPropertyOptional({ example: true, description: 'Whether the availability slot is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
