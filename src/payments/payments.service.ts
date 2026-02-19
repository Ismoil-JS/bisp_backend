import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CompletePaymentDto } from './dto/complete-payment.dto';
import { PaymentStatus, BookingStatus, UserRole } from '@prisma/client';

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findOne(id: string, userId: string, role: UserRole) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: {
        booking: {
          include: {
            learner: { include: { user: true } },
            tutor: { include: { user: true } },
          },
        },
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    // Check authorization
    if (role === UserRole.learner) {
      const learnerProfile = await this.prisma.learnerProfile.findUnique({
        where: { userId },
      });
      if (payment.learnerId !== learnerProfile?.id) {
        throw new ForbiddenException('Access denied');
      }
    } else if (role === UserRole.tutor) {
      const tutorProfile = await this.prisma.tutorProfile.findUnique({
        where: { userId },
      });
      if (payment.tutorId !== tutorProfile?.id) {
        throw new ForbiddenException('Access denied');
      }
    }

    return payment;
  }

  async completePayment(bookingId: string, learnerId: string, dto: CompletePaymentDto) {
    const learnerProfile = await this.prisma.learnerProfile.findUnique({
      where: { userId: learnerId },
    });

    if (!learnerProfile) {
      throw new NotFoundException('Learner profile not found');
    }

    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { payments: true },
    });

    if (!booking || booking.learnerId !== learnerProfile.id) {
      throw new NotFoundException('Booking not found');
    }

    const payment = booking.payments[0];
    if (!payment) {
      throw new NotFoundException('Payment not found for this booking');
    }

    if (payment.paymentStatus === PaymentStatus.completed) {
      throw new BadRequestException('Payment already completed');
    }

    // Update payment status
    const updatedPayment = await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        paymentMethod: dto.paymentMethod,
        paymentStatus: PaymentStatus.completed,
        externalTxId: dto.externalTxId,
        completedAt: new Date(),
      },
    });

    // Update booking status to confirmed
    await this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: BookingStatus.confirmed,
      },
    });

    // Update tutor earnings aggregates
    const tutorProfile = await this.prisma.tutorProfile.findUnique({
      where: { id: booking.tutorId },
    });

    if (tutorProfile) {
      await this.prisma.tutorProfile.update({
        where: { id: tutorProfile.id },
        data: {
          totalEarnings: tutorProfile.totalEarnings + payment.totalAmount,
          platformCommission: tutorProfile.platformCommission + payment.platformFee,
          netEarnings: tutorProfile.netEarnings + payment.tutorPayout,
        },
      });
    }

    // Update learner spending
    await this.prisma.learnerProfile.update({
      where: { id: learnerProfile.id },
      data: {
        totalAmountSpent: learnerProfile.totalAmountSpent + payment.totalAmount,
      },
    });

    return updatedPayment;
  }

  async findAll(userId: string, role: UserRole) {
    if (role === UserRole.learner) {
      const learnerProfile = await this.prisma.learnerProfile.findUnique({
        where: { userId },
      });
      if (!learnerProfile) {
        throw new NotFoundException('Learner profile not found');
      }
      return this.prisma.payment.findMany({
        where: { learnerId: learnerProfile.id },
        include: {
          booking: {
            include: {
              tutor: {
                include: { user: { select: { fullName: true } } },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    } else if (role === UserRole.tutor) {
      const tutorProfile = await this.prisma.tutorProfile.findUnique({
        where: { userId },
      });
      if (!tutorProfile) {
        throw new NotFoundException('Tutor profile not found');
      }
      return this.prisma.payment.findMany({
        where: { tutorId: tutorProfile.id },
        include: {
          booking: {
            include: {
              learner: {
                include: { user: { select: { fullName: true } } },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    }
    throw new ForbiddenException('Invalid role');
  }
}
