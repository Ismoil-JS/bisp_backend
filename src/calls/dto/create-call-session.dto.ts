import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCallSessionDto {
  @ApiProperty({ example: 'zoom', description: 'Video call provider (zoom, google-meet, etc.)' })
  @IsString()
  provider: string;

  @ApiPropertyOptional({ example: 'meeting-123456', description: 'Provider meeting ID' })
  @IsOptional()
  @IsString()
  providerMeetingId?: string;
}
