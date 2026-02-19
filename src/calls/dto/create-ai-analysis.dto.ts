import { IsString, IsOptional, IsNumber, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateAiAnalysisDto {
  @ApiProperty({ example: 'The session focused on speaking fluency and pronunciation', description: 'AI-generated session summary' })
  @IsString()
  summaryText: string;

  @ApiPropertyOptional({ example: 'Good vocabulary range and clear pronunciation', description: 'Learner strengths identified by AI' })
  @IsOptional()
  @IsString()
  learnerStrengths?: string;

  @ApiPropertyOptional({ example: 'Needs improvement in grammar accuracy', description: 'Learner weaknesses identified by AI' })
  @IsOptional()
  @IsString()
  learnerWeaknesses?: string;

  @ApiPropertyOptional({ example: 'Practice Part 2 speaking topics', description: 'AI-suggested homework' })
  @IsOptional()
  @IsString()
  suggestedHomework?: string;

  @ApiPropertyOptional({ example: 'Focus on grammar structures', description: 'AI-recommended next focus area' })
  @IsOptional()
  @IsString()
  nextFocus?: string;

  @ApiPropertyOptional({ example: 'B2', description: 'CEFR level estimate' })
  @IsOptional()
  @IsString()
  cefrEstimate?: string;

  @ApiPropertyOptional({ example: 6.5, description: 'IELTS band score estimate', minimum: 0, maximum: 9 })
  @IsOptional()
  @IsNumber()
  bandEstimate?: number;

  @ApiPropertyOptional({ example: { model: 'gpt-4', confidence: 0.87 }, description: 'AI metadata (model used, confidence scores, etc.)' })
  @IsOptional()
  @IsObject()
  aiMetadata?: Record<string, any>;
}
