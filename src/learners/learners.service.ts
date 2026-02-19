import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateLearnerProfileDto } from './dto/update-learner-profile.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class LearnersService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string) {
    const profile = await this.prisma.learnerProfile.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            fullName: true,
            city: true,
            phoneNumber: true,
            profilePictureUrl: true,
          },
        },
      },
    });

    if (!profile) {
      throw new NotFoundException('Learner profile not found');
    }

    return profile;
  }

  async updateProfile(userId: string, dto: UpdateLearnerProfileDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== UserRole.learner) {
      throw new ForbiddenException('Only learners can update learner profiles');
    }

    const profile = await this.prisma.learnerProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Learner profile not found');
    }

    return this.prisma.learnerProfile.update({
      where: { userId },
      data: {
        targetBandScore: dto.targetBandScore,
        currentBandScore: dto.currentBandScore,
        primaryFocusModule: dto.primaryFocusModule,
        learningPace: dto.learningPace,
        budgetPerSession: dto.budgetPerSession,
        aiPreferences: dto.aiPreferences,
      },
    });
  }
}
