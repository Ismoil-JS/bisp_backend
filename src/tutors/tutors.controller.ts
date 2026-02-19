import { Body, Controller, Get, Patch, Query, UseGuards, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiParam } from '@nestjs/swagger';
import { TutorsService } from './tutors.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { UpdateTutorProfileDto } from './dto/update-tutor-profile.dto';

@ApiTags('tutors')
@Controller('tutors')
export class TutorsController {
  constructor(private readonly tutorsService: TutorsService) {}

  @Get()
  @ApiOperation({ summary: 'Search tutors' })
  @ApiQuery({ name: 'module', required: false, description: 'Filter by teaching module' })
  @ApiQuery({ name: 'minRating', required: false, description: 'Minimum rating' })
  @ApiQuery({ name: 'maxPrice', required: false, description: 'Maximum session price' })
  @ApiQuery({ name: 'city', required: false, description: 'Filter by city' })
  @ApiResponse({ status: 200, description: 'List of tutors' })
  searchTutors(
    @Query('module') module?: string,
    @Query('minRating') minRating?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('city') city?: string,
  ) {
    return this.tutorsService.searchTutors({
      module,
      minRating: minRating ? parseFloat(minRating) : undefined,
      maxPrice: maxPrice ? parseInt(maxPrice) : undefined,
      city,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get tutor public profile' })
  @ApiParam({ name: 'id', description: 'Tutor ID' })
  @ApiResponse({ status: 200, description: 'Tutor profile retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Tutor not found or not verified' })
  getTutor(@Param('id') tutorId: string) {
    return this.tutorsService.getPublicProfile(tutorId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me/profile')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get current tutor profile' })
  @ApiResponse({ status: 200, description: 'Tutor profile retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Tutor profile not found' })
  getMyProfile(@CurrentUser() user: JwtPayload) {
    return this.tutorsService.getProfile(user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('me/profile')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update tutor profile' })
  @ApiResponse({ status: 200, description: 'Tutor profile updated successfully' })
  @ApiResponse({ status: 403, description: 'Only tutors can update tutor profiles' })
  updateMyProfile(
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateTutorProfileDto,
  ) {
    return this.tutorsService.updateProfile(user.sub, dto);
  }
}
