import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(bookingId: string, learnerId: string, dto: CreateReviewDto) {
    const learnerProfile = await this.prisma.learnerProfile.findUnique({
      where: { userId: learnerId },
    });

    if (!learnerProfile) {
      throw new NotFoundException('Learner profile not found');
    }

    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { reviews: true },
    });

    if (!booking || booking.learnerId !== learnerProfile.id) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.status !== 'completed') {
      throw new BadRequestException('Can only review completed bookings');
    }

    // Check if review already exists
    const existingReview = await this.prisma.review.findFirst({
      where: {
        bookingId,
        learnerId: learnerProfile.id,
      },
    });

    if (existingReview) {
      throw new ConflictException('Review already exists for this booking');
    }

    const review = await this.prisma.review.create({
      data: {
        bookingId,
        learnerId: learnerProfile.id,
        tutorId: booking.tutorId,
        rating: dto.rating,
        comment: dto.comment,
      },
    });

    // Update tutor rating aggregates
    await this.updateTutorRatings(booking.tutorId);

    return review;
  }

  async findAllByTutor(tutorId: string) {
    const tutorProfile = await this.prisma.tutorProfile.findUnique({
      where: { id: tutorId },
    });

    if (!tutorProfile) {
      throw new NotFoundException('Tutor not found');
    }

    return this.prisma.review.findMany({
      where: { tutorId },
      include: {
        learner: {
          include: {
            user: {
              select: {
                fullName: true,
                profilePictureUrl: true,
              },
            },
          },
        },
        booking: {
          select: {
            scheduledStartTime: true,
            focusModule: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateTutorRatings(tutorId: string) {
    const reviews = await this.prisma.review.findMany({
      where: { tutorId },
      select: { rating: true },
    });

    const totalReviews = reviews.length;
    const averageRating =
      totalReviews > 0
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
        : 0;

    await this.prisma.tutorProfile.update({
      where: { id: tutorId },
      data: {
        averageRating,
        totalReviews: totalReviews,
      },
    });
  }

  async findOne(id: string) {
    const review = await this.prisma.review.findUnique({
      where: { id },
      include: {
        learner: {
          include: {
            user: {
              select: {
                fullName: true,
                profilePictureUrl: true,
              },
            },
          },
        },
        tutor: {
          include: {
            user: {
              select: {
                fullName: true,
              },
            },
          },
        },
        booking: true,
      },
    });

    if (!review) {
      throw new NotFoundException('Review not found');
    }

    return review;
  }
}
