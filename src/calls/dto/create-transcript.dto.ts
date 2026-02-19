import { IsString, IsOptional, IsNumber, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTranscriptDto {
  @ApiProperty({ example: 'Hello, how are you today?', description: 'Transcribed text from speech-to-text' })
  @IsString()
  transcriptText: string;

  @ApiPropertyOptional({ example: 'en', description: 'Language code' })
  @IsOptional()
  @IsString()
  language?: string;

  @ApiPropertyOptional({ example: 150, description: 'Word count in transcript' })
  @IsOptional()
  @IsNumber()
  wordCount?: number;

  @ApiPropertyOptional({ example: { confidence: 0.95 }, description: 'Raw payload from STT service' })
  @IsOptional()
  @IsObject()
  rawPayload?: Record<string, any>;
}
