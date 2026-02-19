import { IsOptional, IsString, IsObject } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class MatchTutorsDto {
  @ApiPropertyOptional({ example: 'writing expert', description: 'Search query for tutor matching' })
  @IsOptional()
  @IsString()
  searchQuery?: string;

  @ApiPropertyOptional({ example: { module: 'writing', minRating: 4.5 }, description: 'Additional search filters' })
  @IsOptional()
  @IsObject()
  searchFilters?: Record<string, any>;
}
