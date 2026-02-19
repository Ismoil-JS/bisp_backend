import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MatchTutorsDto } from './dto/match-tutors.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class AiService {
  constructor(private readonly prisma: PrismaService) {}

  async matchTutors(learnerId: string, dto: MatchTutorsDto) {
    const learnerProfile = await this.prisma.learnerProfile.findUnique({
      where: { userId: learnerId },
    });

    if (!learnerProfile) {
      throw new NotFoundException('Learner profile not found');
    }

    const filters = dto.searchFilters || {};
    const moduleFilter = filters.module || learnerProfile.primaryFocusModule;
    const budgetFilter = filters.budget || learnerProfile.budgetPerSession;

    // Build where clause
    const where: any = {
      verificationStatus: 'verified',
      isAcceptingStudents: true,
    };

    if (moduleFilter) {
      where.teachingModules = { has: moduleFilter };
    }

    if (budgetFilter) {
      where.sessionPrice = { lte: budgetFilter };
    }

    if (filters.city) {
      where.user = { city: filters.city };
    }

    // Get tutors
    const tutors = await this.prisma.tutorProfile.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            city: true,
            profilePictureUrl: true,
          },
        },
        expertise: true,
      },
    });

    // Calculate match scores
    const tutorsWithScores = tutors.map((tutor) => {
      let matchScore = 0;

      // Module match (40 points)
      if (moduleFilter && tutor.teachingModules.includes(moduleFilter)) {
        matchScore += 40;
      }

      // Rating quality (30 points)
      if (tutor.averageRating >= 4.5) {
        matchScore += 30;
      } else if (tutor.averageRating >= 4.0) {
        matchScore += 25;
      } else if (tutor.averageRating >= 3.5) {
        matchScore += 15;
      } else {
        matchScore += 5;
      }

      // Price match (20 points)
      if (budgetFilter) {
        if (tutor.sessionPrice <= budgetFilter) {
          matchScore += 20;
        } else if (tutor.sessionPrice <= budgetFilter * 1.2) {
          matchScore += 15;
        } else {
          matchScore += 5;
        }
      }

      // Experience (10 points)
      if (tutor.yearsOfExperience !== null && tutor.yearsOfExperience !== undefined) {
        if (tutor.yearsOfExperience >= 5) {
          matchScore += 10;
        } else if (tutor.yearsOfExperience >= 3) {
          matchScore += 7;
        } else {
          matchScore += 5;
        }
      } else {
        matchScore += 5;
      }

      return {
        ...tutor,
        matchScore,
      };
    });

    // Sort by match score
    tutorsWithScores.sort((a, b) => b.matchScore - a.matchScore);

    // Save matching history
    await this.prisma.aiMatchingHistory.create({
      data: {
        learnerId: learnerProfile.id,
        searchQuery: dto.searchQuery,
        searchFilters: filters,
        recommendedTutors: tutorsWithScores.map((t) => ({
          tutorId: t.id,
          matchScore: t.matchScore,
          sessionPrice: t.sessionPrice,
        })),
      },
    });

    return tutorsWithScores;
  }

  async getMatchingHistory(learnerId: string) {
    const learnerProfile = await this.prisma.learnerProfile.findUnique({
      where: { userId: learnerId },
    });

    if (!learnerProfile) {
      throw new NotFoundException('Learner profile not found');
    }

    return this.prisma.aiMatchingHistory.findMany({
      where: { learnerId: learnerProfile.id },
      orderBy: { createdAt: 'desc' },
    });
  }
}
