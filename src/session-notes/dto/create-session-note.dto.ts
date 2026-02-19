import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CreateSessionNoteDto {
  @ApiPropertyOptional({ example: 'Session focused on essay structure and coherence', description: 'Session summary' })
  @IsOptional()
  @IsString()
  summary?: string;

  @ApiPropertyOptional({ example: 'Good vocabulary and willingness to speak', description: 'Learner strengths' })
  @IsOptional()
  @IsString()
  strengths?: string;

  @ApiPropertyOptional({ example: 'Work on time management in writing', description: 'Areas for improvement' })
  @IsOptional()
  @IsString()
  improvements?: string;

  @ApiPropertyOptional({ example: 'Complete Task 2 essay from the book', description: 'Assigned homework' })
  @IsOptional()
  @IsString()
  homework?: string;

  @ApiPropertyOptional({ example: 'Practice Part 2 speaking', description: 'Recommended next focus' })
  @IsOptional()
  @IsString()
  nextFocus?: string;
}
