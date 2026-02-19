import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';
import { AvailabilityService } from './availability.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { CreateAvailabilityDto } from './dto/create-availability.dto';
import { UpdateAvailabilityDto } from './dto/update-availability.dto';

@ApiTags('availability')
@Controller('availability')
export class AvailabilityController {
  constructor(private readonly availabilityService: AvailabilityService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create availability slot' })
  @ApiResponse({ status: 201, description: 'Availability slot created successfully' })
  @ApiResponse({ status: 403, description: 'Only tutors can manage availability' })
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateAvailabilityDto) {
    return this.availabilityService.create(user.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get all availability slots for current tutor' })
  @ApiResponse({ status: 200, description: 'Availability slots retrieved successfully' })
  findAll(@CurrentUser() user: JwtPayload) {
    return this.availabilityService.findAll(user.sub);
  }

  @Get('tutor/:tutorId')
  @ApiOperation({ summary: 'Get available slots for a tutor on a specific date' })
  @ApiParam({ name: 'tutorId', description: 'Tutor ID' })
  @ApiQuery({ name: 'date', description: 'Date to check availability (ISO format)' })
  @ApiResponse({ status: 200, description: 'Available slots retrieved successfully' })
  findAvailableSlots(
    @Param('tutorId') tutorId: string,
    @Query('date') date: string,
  ) {
    return this.availabilityService.findAvailableSlots(tutorId, new Date(date));
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update availability slot' })
  @ApiParam({ name: 'id', description: 'Availability slot ID' })
  @ApiResponse({ status: 200, description: 'Availability slot updated successfully' })
  update(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: UpdateAvailabilityDto,
  ) {
    return this.availabilityService.update(user.sub, id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete availability slot' })
  @ApiParam({ name: 'id', description: 'Availability slot ID' })
  @ApiResponse({ status: 200, description: 'Availability slot deleted successfully' })
  remove(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.availabilityService.remove(user.sub, id);
  }
}
