import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { LearnersService } from './learners.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { UpdateLearnerProfileDto } from './dto/update-learner-profile.dto';

@ApiTags('learners')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('learners')
export class LearnersController {
  constructor(private readonly learnersService: LearnersService) {}

  @Get('me/profile')
  @ApiOperation({ summary: 'Get current learner profile' })
  @ApiResponse({ status: 200, description: 'Learner profile retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Learner profile not found' })
  getMyProfile(@CurrentUser() user: JwtPayload) {
    return this.learnersService.getProfile(user.sub);
  }

  @Patch('me/profile')
  @ApiOperation({ summary: 'Update learner profile' })
  @ApiResponse({ status: 200, description: 'Learner profile updated successfully' })
  @ApiResponse({ status: 403, description: 'Only learners can update learner profiles' })
  updateMyProfile(
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateLearnerProfileDto,
  ) {
    return this.learnersService.updateProfile(user.sub, dto);
  }
}
