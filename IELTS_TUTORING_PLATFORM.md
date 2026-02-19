## IELTS Tutoring Platform Backend

### Project overview

This backend powers an AI‑enhanced IELTS tutoring platform where **learners book 30‑minute webcam sessions with verified tutors** and receive **structured feedback** on their performance.  
It provides:

- **User management** for admins, tutors, and learners
- **Tutor discovery** with AI‑assisted matching based on goals, budget, and modules (writing/speaking/etc.)
- **Booking & availability** for fixed 30‑minute sessions
- **Payments** with a fixed platform commission
- **Reviews and session feedback**, including tutor notes and AI‑generated summaries
- **Call/session tracking** with transcripts and AI analysis (designed for future STT/LLM integration)

### Tech stack

- **Runtime**: Node.js (NestJS framework)
- **Framework**: `@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express`
- **ORM**: Prisma (`@prisma/client`, `prisma`)
- **Database**: PostgreSQL
- **Testing**: Jest, Supertest
- **Tooling**: TypeScript, ESLint, Prettier

---

### Getting started

#### Prerequisites

- Node.js **20.x** (project currently uses Nest 11 and Prisma 5)
- PostgreSQL instance (local or remote)

#### Environment variables

Create a `.env` file in the project root:

```env
DATABASE_URL="postgresql://<user>:<password>@localhost:5432/<database>?schema=public"
```

Adjust `user`, `password`, and `database` to match your local PostgreSQL setup.

#### Install dependencies

```bash
npm install
```

#### Database setup

Edit `prisma/schema.prisma` with your actual models (currently contains a sample `User` model), then run:

```bash
npx prisma migrate dev --name init
npx prisma generate
```

#### Run the development server

```bash
npm run start:dev
```

The API will be available on `http://localhost:3000` by default.

---

### Database schema (conceptual design)

The current Prisma schema only defines a basic `User` model. The platform is designed to evolve toward the following domain model (PostgreSQL tables / Prisma models):

- **`users`**: all accounts (admin, tutor, learner)
  - Core fields: `user_id`, `email`, `password_hash`, `role`, `full_name`, `status`, `email_verified`, timestamps.
- **`learner_profiles`**: learner‑specific details and preferences
  - Links to `users` via `learner_id`.
  - Stores band scores, target module, learning pace, budget, and `ai_preferences` (JSONB).
- **`tutor_profiles`**: tutor‑specific details
  - Links to `users` via `tutor_id`.
  - Fields for bio, headline, years of experience, IELTS score, verification status, `teaching_modules` (array), `session_price`, availability flags, aggregate stats (sessions, earnings, ratings).
- **`tutor_expertise`**: topics tutors specialize in
  - `expertise_id`, `tutor_id`, `topic_name`, `module`, `description`.
- **`tutor_availability`**: weekly availability slots
  - `availability_id`, `tutor_id`, `day_of_week`, `start_time`, `end_time`, `is_active`.
- **`bookings`**: 30‑minute tutoring sessions
  - `booking_id`, `learner_id`, `tutor_id`, `scheduled_start_time`, `scheduled_end_time` (always start + 30 minutes), `focus_module`, `status`, optional `meeting_url` and `meeting_id`.
- **`payments`**: payments per booking (no refunds)
  - `payment_id`, `booking_id`, `learner_id`, `tutor_id`, `total_amount`, `platform_fee` (10%), `tutor_payout` (90%), `payment_method`, `payment_status`, `external_transaction_id`, `completed_at`.
- **`reviews`**: 1–5 star ratings and comments
  - `review_id`, `booking_id`, `learner_id`, `tutor_id`, `rating`, `comment`, optional `tutor_response`.
- **`session_notes`**: structured tutor feedback per session
  - `session_note_id`, `booking_id`, `tutor_id`, `learner_id`, `summary`, `strengths`, `improvements`, `homework`, `next_focus`.
- **`ai_matching_history`**: history of AI tutor recommendations
  - `matching_id`, `learner_id`, `search_query`, `search_filters` (JSONB), `recommended_tutors` (JSONB array), `selected_tutor_id`, `resulted_in_booking`.
- **`notifications`**: user notifications
  - `notification_id`, `user_id`, `title`, `message`, `notification_type`, `is_read`, timestamps.
- **`call_sessions`**: actual video/voice call instances
  - `call_session_id`, `booking_id`, `tutor_id`, `learner_id`, `provider`, `provider_meeting_id`, `start_time`, `end_time`, `status`.
- **`call_transcripts`**: transcripts for each call
  - `call_transcript_id`, `call_session_id`, `transcript_text`, optional `language`, `word_count`, and raw STT payload (`raw_payload` JSONB).
- **`ai_call_analysis`**: AI‑generated summaries and feedback
  - `ai_call_analysis_id`, `call_session_id`, `call_transcript_id`, `summary_text`, `learner_strengths`, `learner_weaknesses`, `suggested_homework`, `next_focus`, optional `cefr_estimate`, `band_estimate`, and `ai_metadata` (JSONB).

This design centers feedback and AI analysis while keeping financial and operational data simple.

---

### Core domain flows

#### Booking flow

1. **Learner discovers tutors** using filters (modules, price, rating) and AI‑assisted ranking.
2. Learner **selects a 30‑minute slot** from the tutor’s availability.
3. A **booking** is created (`bookings`), initially with status `pending` or `confirmed`.
4. A **payment** record (`payments`) is created/linked; external gateways (Payme/Uzcard/Click) handle actual charging.
5. On successful payment, the booking is **confirmed**, and a `call_session` record is prepared with the provider meeting ID/URL.

#### Session & feedback flow

1. At the scheduled time, learner and tutor join the **video call** (tracked in `call_sessions`).
2. Audio from the call is streamed to a **speech‑to‑text (STT) provider**, which returns a transcript.
3. The final transcript is stored in `call_transcripts` (and optionally segmented per speaker).
4. An **AI analysis job** runs on the transcript and stores results in `ai_call_analysis`.
5. The tutor optionally fills in **`session_notes`** with human feedback (strengths, weaknesses, homework).
6. The learner can leave a **`review`** (1–5 stars + comment) linked to the same booking.

Learners later see a combined view: ratings, tutor notes, and AI summary for each completed session.

#### AI matching flow

1. Learner profile stores **preferences and constraints** (`learner_profiles.ai_preferences`, budget, target band, primary module).
2. When searching for tutors, the backend:
   - Filters tutors by verification status, modules taught, and whether they are accepting students.
   - Ranks results based on a scoring function (module match, rating, price, experience).
3. The **top candidates** and scoring details are logged in `ai_matching_history` for analytics and future improvements.

---

### AI & speech‑to‑text integration

The platform is designed to integrate with external AI providers for:

- **Real‑time or post‑call speech‑to‑text (STT)** to obtain transcripts
- **Large language models (LLMs)** to generate summaries and learning feedback

Typical pipeline:

1. During or after a `call_session`, the raw audio is sent to an STT provider (e.g., OpenAI Realtime, Deepgram, AssemblyAI).
2. STT responses (JSON) are stored as `raw_payload` in `call_transcripts`, and a plain‑text `transcript_text` is extracted.
3. A background job calls an LLM with the transcript and context (learner goals, session focus).
4. The model returns:
   - Short **summary** of the session
   - **Strengths and weaknesses** of the learner’s performance
   - **Suggested homework** and **next focus**
5. These are written into `ai_call_analysis` and can be surfaced in the learner and tutor dashboards.

All provider keys, model names, and tuning parameters should live in environment variables or configuration modules, not in source code.

---

### API overview (planned)

High‑level REST endpoints (actual Nest modules/controllers can be organized by feature):

- **Auth**
  - `POST /api/auth/register`
  - `POST /api/auth/login`
  - `POST /api/auth/logout`
- **Tutors**
  - `GET  /api/tutors` – search/browse tutors
  - `GET  /api/tutors/:id` – tutor details
  - `POST /api/tutors` – tutor registration
  - `PUT  /api/tutors/:id` – update tutor profile
  - `GET  /api/tutors/:id/availability`
  - `POST /api/tutors/:id/availability`
  - `GET  /api/tutors/:id/dashboard` – earnings, sessions, reviews
- **Bookings**
  - `POST   /api/bookings` – create booking
  - `GET    /api/bookings` – list learner/tutor bookings
  - `DELETE /api/bookings/:id` – cancel booking
- **Payments**
  - `POST /api/payments` – initiate/process payment
  - `GET  /api/payments/:id` – payment status
- **Reviews & feedback**
  - `POST /api/reviews` – submit review
  - `GET  /api/reviews/tutor/:tutorId` – list tutor reviews
  - `GET  /api/session-notes/:bookingId` – tutor/AI feedback for a session
- **AI**
  - `POST /api/ai/match-tutors` – tutor recommendations
  - `GET  /api/ai/call-analysis/:bookingId` – AI call summaries and insights

These endpoints would be implemented as NestJS modules (e.g., `AuthModule`, `UsersModule`, `TutorsModule`, `BookingsModule`, `PaymentsModule`, `ReviewsModule`, `AiModule`), using Prisma for data access.

---

### Development conventions

- **Architecture**
  - Standard NestJS layering: controllers → services → repositories/Prisma client.
  - A shared `PrismaService` (global module) manages database connections.
- **Validation & error handling**
  - Prefer DTOs with `class-validator` and `class-transformer` for request validation.
  - Use Nest’s exception filters (e.g., `HttpException`) for consistent error responses.
- **Code style**
  - TypeScript with strict typing where practical.
  - ESLint and Prettier are included; run `npm run lint` and `npm run format` before committing.

---

### Roadmap / future work

- Implement full Prisma schema reflecting the conceptual design and generate migrations.
- Build feature‑oriented Nest modules for auth, tutors, bookings, payments, reviews, notifications, and AI.
- Integrate a real video provider (Zoom, Daily, etc.) and wire up `call_sessions`.
- Add STT and LLM providers to populate `call_transcripts` and `ai_call_analysis`.
- Implement dashboards for learners and tutors (progress over time, earnings, satisfaction).
- Add additional security features (rate limiting, 2FA, audit logging) as the platform grows.

