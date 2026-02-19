import { IsOptional, IsString, IsNumber, IsArray, IsBoolean, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateTutorProfileDto {
  @ApiPropertyOptional({ example: 'Experienced IELTS tutor with 5+ years', description: 'Tutor bio' })
  @IsOptional()
  @IsString()
  bio?: string;

  @ApiPropertyOptional({ example: 'IELTS Expert | 5+ Years', description: 'Tutor headline' })
  @IsOptional()
  @IsString()
  headline?: string;

  @ApiPropertyOptional({ example: 5, description: 'Years of teaching experience', minimum: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  yearsOfExperience?: number;

  @ApiPropertyOptional({ example: 8.0, description: 'Tutor IELTS score', minimum: 0, maximum: 9 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(9)
  ieltsScore?: number;

  @ApiPropertyOptional({ example: 'https://example.com/certificate.pdf', description: 'IELTS certificate URL' })
  @IsOptional()
  @IsString()
  ieltsCertificateUrl?: string;

  @ApiPropertyOptional({ example: ['writing', 'speaking'], description: 'Teaching modules array' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  teachingModules?: string[];

  @ApiPropertyOptional({ example: ['structured', 'patient'], description: 'Teaching style keywords' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  teachingStyleKeywords?: string[];

  @ApiPropertyOptional({ example: 100000, description: 'Session price per 30 minutes', minimum: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  sessionPrice?: number;

  @ApiPropertyOptional({ example: true, description: 'Whether tutor is accepting new students' })
  @IsOptional()
  @IsBoolean()
  isAcceptingStudents?: boolean;
}
