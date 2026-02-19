import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSessionNoteDto } from './dto/create-session-note.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class SessionNotesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(bookingId: string, tutorId: string, dto: CreateSessionNoteDto) {
    const tutorProfile = await this.prisma.tutorProfile.findUnique({
      where: { userId: tutorId },
    });

    if (!tutorProfile) {
      throw new NotFoundException('Tutor profile not found');
    }

    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
    });

    if (!booking || booking.tutorId !== tutorProfile.id) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.status === 'cancelled') {
      throw new BadRequestException('Cannot create notes for cancelled bookings');
    }

    // Check if note already exists
    const existingNote = await this.prisma.sessionNote.findFirst({
      where: { bookingId },
    });

    if (existingNote) {
      throw new BadRequestException('Session note already exists for this booking');
    }

    return this.prisma.sessionNote.create({
      data: {
        bookingId,
        tutorId: tutorProfile.id,
        learnerId: booking.learnerId,
        summary: dto.summary,
        strengths: dto.strengths,
        improvements: dto.improvements,
        homework: dto.homework,
        nextFocus: dto.nextFocus,
      },
    });
  }

  async update(bookingId: string, tutorId: string, dto: CreateSessionNoteDto) {
    const tutorProfile = await this.prisma.tutorProfile.findUnique({
      where: { userId: tutorId },
    });

    if (!tutorProfile) {
      throw new NotFoundException('Tutor profile not found');
    }

    const note = await this.prisma.sessionNote.findFirst({
      where: {
        bookingId,
        tutorId: tutorProfile.id,
      },
    });

    if (!note) {
      throw new NotFoundException('Session note not found');
    }

    return this.prisma.sessionNote.update({
      where: { id: note.id },
      data: {
        summary: dto.summary,
        strengths: dto.strengths,
        improvements: dto.improvements,
        homework: dto.homework,
        nextFocus: dto.nextFocus,
      },
    });
  }

  async findByBooking(bookingId: string, userId: string, role: UserRole) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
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

    return this.prisma.sessionNote.findFirst({
      where: { bookingId },
      include: {
        tutor: {
          include: {
            user: {
              select: {
                fullName: true,
              },
            },
          },
        },
      },
    });
  }
}
