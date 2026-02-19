import { PrismaClient, UserRole, BookingStatus, PaymentStatus, PaymentMethod, Booking, CallSession, CallTranscript } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const HASH = bcrypt.hashSync('password123', 10);

function addDays(d: Date, days: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + days);
  return r;
}

function addMinutes(d: Date, mins: number): Date {
  return new Date(d.getTime() + mins * 60 * 1000);
}

function timeOn(day: Date, hour: number, minute: number): Date {
  const t = new Date(day);
  t.setHours(hour, minute, 0, 0);
  return t;
}

async function main() {
  console.log('Seeding database...');

  // Clear existing seed-dependent data so seed is re-runnable (keeps users/profiles via upsert)
  await prisma.aiCallAnalysis.deleteMany({});
  await prisma.callTranscript.deleteMany({});
  await prisma.callSession.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.aiMatchingHistory.deleteMany({});
  await prisma.sessionNote.deleteMany({});
  await prisma.review.deleteMany({});
  await prisma.payment.deleteMany({});
  await prisma.booking.deleteMany({});
  await prisma.tutorAvailability.deleteMany({});
  await prisma.tutorExpertise.deleteMany({});

  // 1. Users: 1 admin + 10 tutors + 10 learners
  const admin = await prisma.user.upsert({
    where: { email: 'admin@ieltstutoring.uz' },
    update: {},
    create: {
      email: 'admin@ieltstutoring.uz',
      passwordHash: HASH,
      role: UserRole.admin,
      fullName: 'Platform Admin',
      city: 'Tashkent',
      status: 'active',
      emailVerified: true,
    },
  });

  const tutorUsers = await Promise.all(
    Array.from({ length: 10 }, (_, i) =>
      prisma.user.upsert({
        where: { email: `tutor${i + 1}@example.com` },
        update: {},
        create: {
          email: `tutor${i + 1}@example.com`,
          passwordHash: HASH,
          role: UserRole.tutor,
          fullName: `Tutor ${i + 1}`,
          phoneNumber: `+9989012345${i.toString().padStart(2, '0')}`,
          city: ['Tashkent', 'Samarkand', 'Bukhara'][i % 3],
          status: 'active',
          emailVerified: true,
        },
      }),
    ),
  );

  const learnerUsers = await Promise.all(
    Array.from({ length: 10 }, (_, i) =>
      prisma.user.upsert({
        where: { email: `learner${i + 1}@example.com` },
        update: {},
        create: {
          email: `learner${i + 1}@example.com`,
          passwordHash: HASH,
          role: UserRole.learner,
          fullName: `Learner ${i + 1}`,
          phoneNumber: `+9989098765${i.toString().padStart(2, '0')}`,
          city: ['Tashkent', 'Samarkand', 'Fergana'][i % 3],
          status: 'active',
          emailVerified: true,
        },
      }),
    ),
  );

  // 2. Learner profiles (10)
  const learnerProfiles = await Promise.all(
    learnerUsers.map((u, i) =>
      prisma.learnerProfile.upsert({
        where: { userId: u.id },
        update: {},
        create: {
          userId: u.id,
          targetBandScore: 6.5 + (i % 4) * 0.5,
          currentBandScore: 5.0 + (i % 3) * 0.5,
          primaryFocusModule: ['writing', 'speaking', 'reading', 'listening'][i % 4],
          learningPace: ['slow', 'moderate', 'fast'][i % 3],
          budgetPerSession: 80000 + i * 10000,
          aiPreferences: { teaching_style: 'structured', interaction_level: 'high' },
          totalSessionsCompleted: i,
          totalAmountSpent: i * 90000,
        },
      }),
    ),
  );

  // 3. Tutor profiles (10)
  const tutorProfiles = await Promise.all(
    tutorUsers.map((u, i) =>
      prisma.tutorProfile.upsert({
        where: { userId: u.id },
        update: {},
        create: {
          userId: u.id,
          bio: `Experienced IELTS tutor ${i + 1} with focus on academic English.`,
          headline: `IELTS Expert | ${3 + (i % 5)}+ Years`,
          yearsOfExperience: 3 + (i % 5),
          ieltsScore: 7.5 + (i % 2) * 0.5,
          verificationStatus: i < 8 ? 'verified' : 'pending',
          verifiedAt: i < 8 ? new Date() : null,
          teachingModules: [['writing', 'speaking'], ['reading', 'listening'], ['writing'], ['speaking']][i % 4],
          teachingStyleKeywords: ['structured', 'patient', 'encouraging'].slice(0, 1 + (i % 3)),
          sessionPrice: 100000 + i * 15000,
          isAcceptingStudents: true,
          totalSessionsCompleted: i * 2,
          totalEarnings: i * 180000,
          platformCommission: i * 20000,
          netEarnings: i * 160000,
          averageRating: 4.0 + (i % 11) / 10,
          totalReviews: i + 1,
        },
      }),
    ),
  );

  // 4. Tutor expertise (10 records)
  const modules = ['writing', 'speaking', 'reading', 'listening'];
  const topics = [
    'Writing Task 2 Essays',
    'Speaking Part 2 Cue Cards',
    'Reading Matching Headings',
    'Listening Section 4',
    'Academic Vocabulary',
    'Grammar for IELTS',
    'Pronunciation',
    'Coherence and Cohesion',
    'Note-taking',
    'Time Management',
  ];
  for (let i = 0; i < 10; i++) {
    await prisma.tutorExpertise.create({
      data: {
        tutorId: tutorProfiles[i % tutorProfiles.length].id,
        topicName: topics[i],
        module: modules[i % 4],
        description: `Expert in ${topics[i]}.`,
      },
    });
  }

  // 5. Tutor availability (10 slots across tutors)
  const baseDate = new Date();
  baseDate.setHours(0, 0, 0, 0);
  for (let i = 0; i < 10; i++) {
    const tutor = tutorProfiles[i % tutorProfiles.length];
    const day = i % 7;
    await prisma.tutorAvailability.create({
      data: {
        tutorId: tutor.id,
        dayOfWeek: day,
        startTime: timeOn(addDays(baseDate, day), 9 + (i % 4), 0),
        endTime: timeOn(addDays(baseDate, day), 13 + (i % 4), 0),
        isActive: true,
      },
    });
  }

  // 6. Bookings (10)
  const bookings: Booking[] = [];
  for (let i = 0; i < 10; i++) {
    const start = addDays(new Date(), i + 1);
    start.setHours(10 + (i % 4), 0, 0, 0);
    const end = addMinutes(start, 30);
    const b = await prisma.booking.create({
      data: {
        learnerId: learnerProfiles[i].id,
        tutorId: tutorProfiles[i % tutorProfiles.length].id,
        scheduledStartTime: start,
        scheduledEndTime: end,
        focusModule: ['writing', 'speaking', 'reading', 'listening'][i % 4],
        status: i < 6 ? BookingStatus.completed : i < 8 ? BookingStatus.confirmed : BookingStatus.pending,
        meetingUrl: i < 6 ? `https://meet.example.com/session-${i + 1}` : null,
      },
    });
    bookings.push(b);
  }

  // 7. Payments (10, one per booking)
  for (let i = 0; i < 10; i++) {
    const b = bookings[i];
    const tutor = await prisma.tutorProfile.findUniqueOrThrow({ where: { id: b.tutorId } });
    const total = tutor.sessionPrice;
    const fee = Math.floor(total * 0.1);
    await prisma.payment.create({
      data: {
        bookingId: b.id,
        learnerId: b.learnerId,
        tutorId: b.tutorId,
        totalAmount: total,
        platformFee: fee,
        tutorPayout: total - fee,
        paymentMethod: ['payme', 'uzcard', 'click'][i % 3] as PaymentMethod,
        paymentStatus: i < 6 ? PaymentStatus.completed : i < 8 ? PaymentStatus.pending : PaymentStatus.pending,
        externalTxId: i < 6 ? `tx-mock-${i + 1}` : null,
        completedAt: i < 6 ? new Date() : null,
      },
    });
  }

  // 8. Reviews (10, for completed bookings)
  for (let i = 0; i < 10; i++) {
    const b = bookings[i];
    await prisma.review.create({
      data: {
        bookingId: b.id,
        learnerId: b.learnerId,
        tutorId: b.tutorId,
        rating: 3 + (i % 3),
        comment: `Great session ${i + 1}, very helpful.`,
        tutorResponse: i % 2 === 0 ? `Thank you for the feedback!` : null,
      },
    });
  }

  // 9. Session notes (10)
  for (let i = 0; i < 10; i++) {
    const b = bookings[i];
    await prisma.sessionNote.create({
      data: {
        bookingId: b.id,
        tutorId: b.tutorId,
        learnerId: b.learnerId,
        summary: `Session ${i + 1} focused on ${b.focusModule}.`,
        strengths: 'Good vocabulary and willingness to speak.',
        improvements: 'Work on time management in writing.',
        homework: 'Complete Task 2 essay from the book.',
        nextFocus: 'Practice Part 2 speaking.',
      },
    });
  }

  // 10. AI matching history (10)
  for (let i = 0; i < 10; i++) {
    await prisma.aiMatchingHistory.create({
      data: {
        learnerId: learnerProfiles[i].id,
        searchQuery: `IELTS ${['writing', 'speaking'][i % 2]} tutor`,
        searchFilters: { module: ['writing', 'speaking', 'reading', 'listening'][i % 4], budget: 100000 },
        recommendedTutors: tutorProfiles.slice(0, 5).map((t, j) => ({ tutorId: t.id, matchScore: 80 - j * 5, sessionPrice: t.sessionPrice })),
        selectedTutorId: tutorProfiles[i % tutorProfiles.length].id,
        resultedInBooking: i % 2 === 0,
      },
    });
  }

  // 11. Notifications (10, spread across users)
  const allUserIds = [admin.id, ...tutorUsers.map((u) => u.id), ...learnerUsers.map((u) => u.id)];
  const types = ['booking_confirmed', 'payment_completed', 'new_review', 'session_reminder', 'profile_updated'];
  for (let i = 0; i < 10; i++) {
    await prisma.notification.create({
      data: {
        userId: allUserIds[i % allUserIds.length],
        title: `Notification ${i + 1}`,
        message: `This is mock notification content for seed ${i + 1}.`,
        notificationType: types[i % types.length],
        isRead: i % 3 === 0,
        readAt: i % 3 === 0 ? new Date() : null,
      },
    });
  }

  // 12. Call sessions (10, one per booking)
  const callSessions: CallSession[] = [];
  for (let i = 0; i < 10; i++) {
    const b = bookings[i];
    const cs = await prisma.callSession.create({
      data: {
        bookingId: b.id,
        tutorId: b.tutorId,
        learnerId: b.learnerId,
        provider: 'zoom',
        providerMeetingId: `meet-${i + 1}`,
        startTime: b.scheduledStartTime,
        endTime: b.scheduledEndTime,
        status: i < 6 ? 'completed' : i < 8 ? 'scheduled' : 'scheduled',
      },
    });
    callSessions.push(cs);
  }

  // 13. Call transcripts (10)
  const transcripts: CallTranscript[] = [];
  for (let i = 0; i < 10; i++) {
    const t = await prisma.callTranscript.create({
      data: {
        callSessionId: callSessions[i].id,
        transcriptText: `Mock transcript for call ${i + 1}. Tutor discussed ${['essay structure', 'fluency', 'vocabulary', 'grammar'][i % 4]} with the learner.`,
        language: 'en',
        wordCount: 50 + i * 10,
        rawPayload: { provider: 'mock-stt', segments: [] },
      },
    });
    transcripts.push(t);
  }

  // 14. AI call analysis (10)
  for (let i = 0; i < 10; i++) {
    await prisma.aiCallAnalysis.create({
      data: {
        callSessionId: callSessions[i].id,
        callTranscriptId: transcripts[i].id,
        summaryText: `Session ${i + 1} summary: Good progress on target skills.`,
        learnerStrengths: 'Clear pronunciation, good ideas.',
        learnerWeaknesses: 'Needs more linking words.',
        suggestedHomework: 'Practice 2-3 essays per week.',
        nextFocus: 'Task 2 conclusion paragraphs.',
        cefrEstimate: ['B1', 'B2', 'C1'][i % 3],
        bandEstimate: 5.5 + (i % 4) * 0.5,
        aiMetadata: { model: 'mock-v1', version: 1 },
      },
    });
  }

  console.log('Seed completed: 10 records per entity (users, profiles, expertise, availability, bookings, payments, reviews, session_notes, ai_matching_history, notifications, call_sessions, call_transcripts, ai_call_analysis).');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
