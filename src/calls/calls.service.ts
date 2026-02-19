import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCallSessionDto } from './dto/create-call-session.dto';
import { UpdateCallSessionDto } from './dto/update-call-session.dto';
import { CreateTranscriptDto } from './dto/create-transcript.dto';
import { CreateAiAnalysisDto } from './dto/create-ai-analysis.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class CallsService {
  constructor(private readonly prisma: PrismaService) {}

  async createCallSession(bookingId: string, userId: string, role: UserRole, dto: CreateCallSessionDto) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        learner: { include: { user: true } },
        tutor: { include: { user: true } },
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

    // Check if call session already exists
    const existing = await this.prisma.callSession.findFirst({
      where: { bookingId },
    });

    if (existing) {
      throw new BadRequestException('Call session already exists for this booking');
    }

    return this.prisma.callSession.create({
      data: {
        bookingId,
        tutorId: booking.tutorId,
        learnerId: booking.learnerId,
        provider: dto.provider,
        providerMeetingId: dto.providerMeetingId,
        status: 'scheduled',
      },
    });
  }

  async updateCallSession(
    callSessionId: string,
    userId: string,
    role: UserRole,
    dto: UpdateCallSessionDto,
  ) {
    const callSession = await this.prisma.callSession.findUnique({
      where: { id: callSessionId },
    });

    if (!callSession) {
      throw new NotFoundException('Call session not found');
    }

    // Check authorization
    if (role === UserRole.learner) {
      const learnerProfile = await this.prisma.learnerProfile.findUnique({
        where: { userId },
      });
      if (callSession.learnerId !== learnerProfile?.id) {
        throw new ForbiddenException('Access denied');
      }
    } else if (role === UserRole.tutor) {
      const tutorProfile = await this.prisma.tutorProfile.findUnique({
        where: { userId },
      });
      if (callSession.tutorId !== tutorProfile?.id) {
        throw new ForbiddenException('Access denied');
      }
    }

    return this.prisma.callSession.update({
      where: { id: callSessionId },
      data: {
        status: dto.status,
        startTime: dto.startTime ? new Date(dto.startTime) : undefined,
        endTime: dto.endTime ? new Date(dto.endTime) : undefined,
      },
    });
  }

  async createTranscript(callSessionId: string, dto: CreateTranscriptDto) {
    const callSession = await this.prisma.callSession.findUnique({
      where: { id: callSessionId },
    });

    if (!callSession) {
      throw new NotFoundException('Call session not found');
    }

    return this.prisma.callTranscript.create({
      data: {
        callSessionId,
        transcriptText: dto.transcriptText,
        language: dto.language,
        wordCount: dto.wordCount,
        rawPayload: dto.rawPayload,
      },
    });
  }

  async createAiAnalysis(callSessionId: string, callTranscriptId: string, dto: CreateAiAnalysisDto) {
    const callSession = await this.prisma.callSession.findUnique({
      where: { id: callSessionId },
    });

    if (!callSession) {
      throw new NotFoundException('Call session not found');
    }

    const transcript = await this.prisma.callTranscript.findUnique({
      where: { id: callTranscriptId },
    });

    if (!transcript || transcript.callSessionId !== callSessionId) {
      throw new NotFoundException('Transcript not found or does not match call session');
    }

    return this.prisma.aiCallAnalysis.create({
      data: {
        callSessionId,
        callTranscriptId,
        summaryText: dto.summaryText,
        learnerStrengths: dto.learnerStrengths,
        learnerWeaknesses: dto.learnerWeaknesses,
        suggestedHomework: dto.suggestedHomework,
        nextFocus: dto.nextFocus,
        cefrEstimate: dto.cefrEstimate,
        bandEstimate: dto.bandEstimate,
        aiMetadata: dto.aiMetadata,
      },
    });
  }

  async getCallSession(callSessionId: string, userId: string, role: UserRole) {
    const callSession = await this.prisma.callSession.findUnique({
      where: { id: callSessionId },
      include: {
        transcripts: true,
        analyses: {
          include: {
            callTranscript: true,
          },
        },
      },
    });

    if (!callSession) {
      throw new NotFoundException('Call session not found');
    }

    // Check authorization
    if (role === UserRole.learner) {
      const learnerProfile = await this.prisma.learnerProfile.findUnique({
        where: { userId },
      });
      if (callSession.learnerId !== learnerProfile?.id) {
        throw new ForbiddenException('Access denied');
      }
    } else if (role === UserRole.tutor) {
      const tutorProfile = await this.prisma.tutorProfile.findUnique({
        where: { userId },
      });
      if (callSession.tutorId !== tutorProfile?.id) {
        throw new ForbiddenException('Access denied');
      }
    }

    return callSession;
  }
}
