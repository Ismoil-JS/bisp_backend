import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { BookingStatus, UserRole } from '@prisma/client';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(learnerId: string, dto: CreateBookingDto) {
    const learner = await this.prisma.user.findUnique({ where: { id: learnerId } });
    if (!learner || learner.role !== UserRole.learner) {
      throw new ForbiddenException('Only learners can create bookings');
    }

    const learnerProfile = await this.prisma.learnerProfile.findUnique({
      where: { userId: learnerId },
    });

    if (!learnerProfile) {
      throw new NotFoundException('Learner profile not found');
    }

    const tutorProfile = await this.prisma.tutorProfile.findUnique({
      where: { id: dto.tutorId },
      include: { user: true },
    });

    if (!tutorProfile || tutorProfile.verificationStatus !== 'verified') {
      throw new NotFoundException('Tutor not found or not verified');
    }

    if (!tutorProfile.isAcceptingStudents) {
      throw new BadRequestException('Tutor is not accepting new students');
    }

    const startTime = new Date(dto.scheduledStartTime);
    const endTime = new Date(startTime.getTime() + 30 * 60 * 1000); // Always 30 minutes

    // Check for conflicts
    const conflictingBooking = await this.prisma.booking.findFirst({
      where: {
        tutorId: dto.tutorId,
        scheduledStartTime: {
          lte: endTime,
        },
        scheduledEndTime: {
          gte: startTime,
        },
        status: {
          not: 'cancelled',
        },
      },
    });

    if (conflictingBooking) {
      throw new ConflictException('This time slot is already booked');
    }

    const booking = await this.prisma.booking.create({
      data: {
        learnerId: learnerProfile.id,
        tutorId: dto.tutorId,
        scheduledStartTime: startTime,
        scheduledEndTime: endTime,
        focusModule: dto.focusModule,
        status: BookingStatus.pending,
      },
      include: {
        learner: {
          include: { user: { select: { fullName: true, email: true } } },
        },
        tutor: {
          include: { user: { select: { fullName: true, email: true } } },
        },
      },
    });

    // Create a pending payment record
    await this.prisma.payment.create({
      data: {
        bookingId: booking.id,
        learnerId: learnerProfile.id,
        tutorId: dto.tutorId,
        totalAmount: tutorProfile.sessionPrice,
        platformFee: Math.floor(tutorProfile.sessionPrice * 0.1),
        tutorPayout: Math.floor(tutorProfile.sessionPrice * 0.9),
        paymentMethod: 'payme', // Default for mock
        paymentStatus: 'pending',
      },
    });

    return booking;
  }

  async findAll(userId: string, role: UserRole) {
    if (role === UserRole.learner) {
      const learnerProfile = await this.prisma.learnerProfile.findUnique({
        where: { userId },
      });
      if (!learnerProfile) {
        throw new NotFoundException('Learner profile not found');
      }
      return this.prisma.booking.findMany({
        where: { learnerId: learnerProfile.id },
        include: {
          tutor: {
            include: { user: { select: { fullName: true, profilePictureUrl: true } } },
          },
          payments: true,
          reviews: true,
        },
        orderBy: { scheduledStartTime: 'desc' },
      });
    } else if (role === UserRole.tutor) {
      const tutorProfile = await this.prisma.tutorProfile.findUnique({
        where: { userId },
      });
      if (!tutorProfile) {
        throw new NotFoundException('Tutor profile not found');
      }
      return this.prisma.booking.findMany({
        where: { tutorId: tutorProfile.id },
        include: {
          learner: {
            include: { user: { select: { fullName: true, profilePictureUrl: true } } },
          },
          payments: true,
          reviews: true,
        },
        orderBy: { scheduledStartTime: 'desc' },
      });
    }
    throw new ForbiddenException('Invalid role');
  }

  async findOne(id: string, userId: string, role: UserRole) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        learner: {
          include: { user: true },
        },
        tutor: {
          include: { user: true },
        },
        payments: true,
        reviews: true,
        sessionNotes: true,
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    // Check authorization
    if (role === UserRole.learner) {
      const learnerProfile = await this.prisma.learnerProfile.findUnique({
        where: { userId },
      });
      if (booking.learnerId !== learnerProfile?.id) {
        throw new ForbiddenException('Access denied');
      }
    } else if (role === UserRole.tutor) {
      const tutorProfile = await this.prisma.tutorProfile.findUnique({
        where: { userId },
      });
      if (booking.tutorId !== tutorProfile?.id) {
        throw new ForbiddenException('Access denied');
      }
    }

    return booking;
  }

  async cancel(id: string, userId: string, role: UserRole, reason?: string) {
    const booking = await this.findOne(id, userId, role);

    if (booking.status === 'completed') {
      throw new BadRequestException('Cannot cancel a completed booking');
    }

    if (booking.status === 'cancelled') {
      throw new BadRequestException('Booking is already cancelled');
    }

    return this.prisma.booking.update({
      where: { id },
      data: {
        status: BookingStatus.cancelled,
        cancelledAt: new Date(),
        cancellationReason: reason,
      },
    });
  }

  async updateStatus(
    id: string,
    tutorId: string,
    status: BookingStatus,
    meetingUrl?: string,
  ) {
    const tutorProfile = await this.prisma.tutorProfile.findUnique({
      where: { userId: tutorId },
    });

    if (!tutorProfile) {
      throw new NotFoundException('Tutor profile not found');
    }

    const booking = await this.prisma.booking.findUnique({
      where: { id },
    });

    if (!booking || booking.tutorId !== tutorProfile.id) {
      throw new NotFoundException('Booking not found');
    }

    return this.prisma.booking.update({
      where: { id },
      data: {
        status,
        meetingUrl,
      },
    });
  }
}
