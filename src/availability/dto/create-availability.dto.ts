import { IsInt, IsDateString, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateAvailabilityDto {
  @ApiProperty({ example: 1, description: 'Day of week (0=Sunday, 1=Monday, ..., 6=Saturday)', minimum: 0, maximum: 6 })
  @IsInt()
  @Min(0)
  @Max(6)
  dayOfWeek: number;

  @ApiProperty({ example: '2026-02-14T09:00:00Z', description: 'Start time (ISO date string)' })
  @IsDateString()
  startTime: string;

  @ApiProperty({ example: '2026-02-14T17:00:00Z', description: 'End time (ISO date string)' })
  @IsDateString()
  endTime: string;
}
