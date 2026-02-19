import { IsOptional, IsNumber, IsString, IsObject, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateLearnerProfileDto {
  @ApiPropertyOptional({ example: 7.0, description: 'Target IELTS band score', minimum: 0, maximum: 9 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(9)
  targetBandScore?: number;

  @ApiPropertyOptional({ example: 5.5, description: 'Current IELTS band score', minimum: 0, maximum: 9 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(9)
  currentBandScore?: number;

  @ApiPropertyOptional({ example: 'writing', description: 'Primary focus module (writing, speaking, reading, listening)' })
  @IsOptional()
  @IsString()
  primaryFocusModule?: string;

  @ApiPropertyOptional({ example: 'moderate', description: 'Learning pace (slow, moderate, fast)' })
  @IsOptional()
  @IsString()
  learningPace?: string;

  @ApiPropertyOptional({ example: 100000, description: 'Budget per session in smallest currency unit', minimum: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  budgetPerSession?: number;

  @ApiPropertyOptional({ example: { teaching_style: 'structured', interaction_level: 'high' }, description: 'AI preferences as JSON object' })
  @IsOptional()
  @IsObject()
  aiPreferences?: Record<string, any>;
}
