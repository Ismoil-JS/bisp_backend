import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAvailabilityDto } from './dto/create-availability.dto';
import { UpdateAvailabilityDto } from './dto/update-availability.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class AvailabilityService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateAvailabilityDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== UserRole.tutor) {
      throw new ForbiddenException('Only tutors can manage availability');
    }

    const tutorProfile = await this.prisma.tutorProfile.findUnique({
      where: { userId },
    });

    if (!tutorProfile) {
      throw new NotFoundException('Tutor profile not found');
    }

    return this.prisma.tutorAvailability.create({
      data: {
        tutorId: tutorProfile.id,
        dayOfWeek: dto.dayOfWeek,
        startTime: new Date(dto.startTime),
        endTime: new Date(dto.endTime),
      },
    });
  }

  async findAll(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== UserRole.tutor) {
      throw new ForbiddenException('Only tutors can view availability');
    }

    const tutorProfile = await this.prisma.tutorProfile.findUnique({
      where: { userId },
    });

    if (!tutorProfile) {
      throw new NotFoundException('Tutor profile not found');
    }

    return this.prisma.tutorAvailability.findMany({
      where: { tutorId: tutorProfile.id },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });
  }

  async findAvailableSlots(tutorId: string, date: Date) {
    const tutorProfile = await this.prisma.tutorProfile.findUnique({
      where: { id: tutorId },
    });

    if (!tutorProfile) {
      throw new NotFoundException('Tutor not found');
    }

    const dayOfWeek = date.getUTCDay();
    const availability = await this.prisma.tutorAvailability.findMany({
      where: {
        tutorId: tutorProfile.id,
        dayOfWeek,
        isActive: true,
      },
    });

    // Get existing bookings for this date
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const bookings = await this.prisma.booking.findMany({
      where: {
        tutorId: tutorProfile.id,
        scheduledStartTime: {
          gte: startOfDay,
          lte: endOfDay,
        },
        status: {
          not: 'cancelled',
        },
      },
    });

    // Calculate available slots (simplified - would need more logic for actual time slots)
    return {
      availability,
      bookedSlots: bookings.map((b) => ({
        start: b.scheduledStartTime,
        end: b.scheduledEndTime,
      })),
    };
  }

  async update(userId: string, availabilityId: string, dto: UpdateAvailabilityDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== UserRole.tutor) {
      throw new ForbiddenException('Only tutors can update availability');
    }

    const tutorProfile = await this.prisma.tutorProfile.findUnique({
      where: { userId },
    });

    if (!tutorProfile) {
      throw new NotFoundException('Tutor profile not found');
    }

    const availability = await this.prisma.tutorAvailability.findUnique({
      where: { id: availabilityId },
    });

    if (!availability || availability.tutorId !== tutorProfile.id) {
      throw new NotFoundException('Availability not found');
    }

    return this.prisma.tutorAvailability.update({
      where: { id: availabilityId },
      data: {
        dayOfWeek: dto.dayOfWeek,
        startTime: dto.startTime ? new Date(dto.startTime) : undefined,
        endTime: dto.endTime ? new Date(dto.endTime) : undefined,
        isActive: dto.isActive,
      },
    });
  }

  async remove(userId: string, availabilityId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== UserRole.tutor) {
      throw new ForbiddenException('Only tutors can delete availability');
    }

    const tutorProfile = await this.prisma.tutorProfile.findUnique({
      where: { userId },
    });

    if (!tutorProfile) {
      throw new NotFoundException('Tutor profile not found');
    }

    const availability = await this.prisma.tutorAvailability.findUnique({
      where: { id: availabilityId },
    });

    if (!availability || availability.tutorId !== tutorProfile.id) {
      throw new NotFoundException('Availability not found');
    }

    return this.prisma.tutorAvailability.delete({
      where: { id: availabilityId },
    });
  }
}
