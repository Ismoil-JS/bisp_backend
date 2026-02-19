import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { CallsService } from './calls.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { CreateCallSessionDto } from './dto/create-call-session.dto';
import { UpdateCallSessionDto } from './dto/update-call-session.dto';
import { CreateTranscriptDto } from './dto/create-transcript.dto';
import { CreateAiAnalysisDto } from './dto/create-ai-analysis.dto';

@ApiTags('calls')
@Controller('calls')
export class CallsController {
  constructor(private readonly callsService: CallsService) {}

  @UseGuards(JwtAuthGuard)
  @Post('booking/:bookingId/session')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create a call session for a booking' })
  @ApiParam({ name: 'bookingId', description: 'Booking ID' })
  @ApiResponse({ status: 201, description: 'Call session created successfully' })
  @ApiResponse({ status: 400, description: 'Cannot create call session for cancelled booking' })
  createCallSession(
    @CurrentUser() user: JwtPayload,
    @Param('bookingId') bookingId: string,
    @Body() dto: CreateCallSessionDto,
  ) {
    return this.callsService.createCallSession(bookingId, user.sub, user.role, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('session/:callSessionId')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update call session status' })
  @ApiParam({ name: 'callSessionId', description: 'Call session ID' })
  @ApiResponse({ status: 200, description: 'Call session updated successfully' })
  updateCallSession(
    @CurrentUser() user: JwtPayload,
    @Param('callSessionId') callSessionId: string,
    @Body() dto: UpdateCallSessionDto,
  ) {
    return this.callsService.updateCallSession(callSessionId, user.sub, user.role, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('session/:callSessionId')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get call session details' })
  @ApiParam({ name: 'callSessionId', description: 'Call session ID' })
  @ApiResponse({ status: 200, description: 'Call session retrieved successfully' })
  getCallSession(
    @CurrentUser() user: JwtPayload,
    @Param('callSessionId') callSessionId: string,
  ) {
    return this.callsService.getCallSession(callSessionId, user.sub, user.role);
  }

  @Post('session/:callSessionId/transcript')
  @ApiOperation({ summary: 'Create transcript for a call session (webhook endpoint)' })
  @ApiParam({ name: 'callSessionId', description: 'Call session ID' })
  @ApiResponse({ status: 201, description: 'Transcript created successfully' })
  createTranscript(
    @Param('callSessionId') callSessionId: string,
    @Body() dto: CreateTranscriptDto,
  ) {
    return this.callsService.createTranscript(callSessionId, dto);
  }

  @Post('session/:callSessionId/transcript/:transcriptId/analysis')
  @ApiOperation({ summary: 'Create AI analysis for a transcript (webhook endpoint)' })
  @ApiParam({ name: 'callSessionId', description: 'Call session ID' })
  @ApiParam({ name: 'transcriptId', description: 'Transcript ID' })
  @ApiResponse({ status: 201, description: 'AI analysis created successfully' })
  createAiAnalysis(
    @Param('callSessionId') callSessionId: string,
    @Param('transcriptId') transcriptId: string,
    @Body() dto: CreateAiAnalysisDto,
  ) {
    return this.callsService.createAiAnalysis(callSessionId, transcriptId, dto);
  }
}
