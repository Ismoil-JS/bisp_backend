import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateTutorProfileDto } from './dto/update-tutor-profile.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class TutorsService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string) {
    const profile = await this.prisma.tutorProfile.findUnique({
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
        expertise: true,
        availability: {
          where: { isActive: true },
        },
      },
    });

    if (!profile) {
      throw new NotFoundException('Tutor profile not found');
    }

    return profile;
  }

  async getPublicProfile(tutorId: string) {
    const profile = await this.prisma.tutorProfile.findUnique({
      where: { id: tutorId },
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
        availability: {
          where: { isActive: true },
        },
      },
    });

    if (!profile || profile.verificationStatus !== 'verified') {
      throw new NotFoundException('Tutor not found or not verified');
    }

    return profile;
  }

  async updateProfile(userId: string, dto: UpdateTutorProfileDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== UserRole.tutor) {
      throw new ForbiddenException('Only tutors can update tutor profiles');
    }

    const profile = await this.prisma.tutorProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Tutor profile not found');
    }

    return this.prisma.tutorProfile.update({
      where: { userId },
      data: {
        bio: dto.bio,
        headline: dto.headline,
        yearsOfExperience: dto.yearsOfExperience,
        ieltsScore: dto.ieltsScore,
        ieltsCertificateUrl: dto.ieltsCertificateUrl,
        teachingModules: dto.teachingModules,
        teachingStyleKeywords: dto.teachingStyleKeywords,
        sessionPrice: dto.sessionPrice,
        isAcceptingStudents: dto.isAcceptingStudents,
      },
    });
  }

  async searchTutors(filters: {
    module?: string;
    minRating?: number;
    maxPrice?: number;
    city?: string;
  }) {
    const where: any = {
      verificationStatus: 'verified',
      isAcceptingStudents: true,
    };

    if (filters.module) {
      where.teachingModules = { has: filters.module };
    }

    if (filters.minRating !== undefined) {
      where.averageRating = { gte: filters.minRating };
    }

    if (filters.maxPrice !== undefined) {
      where.sessionPrice = { lte: filters.maxPrice };
    }

    if (filters.city) {
      where.user = { city: filters.city };
    }

    return this.prisma.tutorProfile.findMany({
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
      orderBy: { averageRating: 'desc' },
    });
  }
}
