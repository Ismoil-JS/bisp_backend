import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { SessionNotesService } from './session-notes.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { CreateSessionNoteDto } from './dto/create-session-note.dto';

@ApiTags('session-notes')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('session-notes')
export class SessionNotesController {
  constructor(private readonly sessionNotesService: SessionNotesService) {}

  @Post('booking/:bookingId')
  @ApiOperation({ summary: 'Create session notes for a booking' })
  @ApiParam({ name: 'bookingId', description: 'Booking ID' })
  @ApiResponse({ status: 201, description: 'Session notes created successfully' })
  @ApiResponse({ status: 400, description: 'Cannot create notes for cancelled bookings' })
  create(
    @CurrentUser() user: JwtPayload,
    @Param('bookingId') bookingId: string,
    @Body() dto: CreateSessionNoteDto,
  ) {
    return this.sessionNotesService.create(bookingId, user.sub, dto);
  }

  @Patch('booking/:bookingId')
  @ApiOperation({ summary: 'Update session notes for a booking' })
  @ApiParam({ name: 'bookingId', description: 'Booking ID' })
  @ApiResponse({ status: 200, description: 'Session notes updated successfully' })
  @ApiResponse({ status: 404, description: 'Session notes not found' })
  update(
    @CurrentUser() user: JwtPayload,
    @Param('bookingId') bookingId: string,
    @Body() dto: CreateSessionNoteDto,
  ) {
    return this.sessionNotesService.update(bookingId, user.sub, dto);
  }

  @Get('booking/:bookingId')
  @ApiOperation({ summary: 'Get session notes for a booking' })
  @ApiParam({ name: 'bookingId', description: 'Booking ID' })
  @ApiResponse({ status: 200, description: 'Session notes retrieved successfully' })
  findByBooking(
    @CurrentUser() user: JwtPayload,
    @Param('bookingId') bookingId: string,
  ) {
    return this.sessionNotesService.findByBooking(bookingId, user.sub, user.role);
  }
}
