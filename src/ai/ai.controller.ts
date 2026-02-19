import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AiService } from './ai.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { MatchTutorsDto } from './dto/match-tutors.dto';

@ApiTags('ai')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('match-tutors')
  @ApiOperation({ summary: 'AI-powered tutor matching for learner' })
  @ApiResponse({ status: 200, description: 'Matching tutors retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Only learners can use AI matching' })
  matchTutors(@CurrentUser() user: JwtPayload, @Body() dto: MatchTutorsDto) {
    return this.aiService.matchTutors(user.sub, dto);
  }

  @Get('matching-history')
  @ApiOperation({ summary: 'Get AI matching history for learner' })
  @ApiResponse({ status: 200, description: 'Matching history retrieved successfully' })
  getMatchingHistory(@CurrentUser() user: JwtPayload) {
    return this.aiService.getMatchingHistory(user.sub);
  }
}
