import { IsString, IsDateString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateBookingDto {
  @ApiProperty({ example: '44c70b45-d277-4c04-a154-721c37124cdc', description: 'Tutor ID' })
  @IsString()
  tutorId: string;

  @ApiProperty({ example: '2026-02-14T10:00:00Z', description: 'Scheduled start time (ISO date string)' })
  @IsDateString()
  scheduledStartTime: string;

  @ApiProperty({ example: 'writing', description: 'Focus module (writing, speaking, reading, listening)' })
  @IsString()
  focusModule: string;
}
