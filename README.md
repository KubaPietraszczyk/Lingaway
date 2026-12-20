<div align="center">

# Lingaway

**AI-powered travel language learning platform**

<p>
  <a href="./README.md">
    <img src="https://img.shields.io/badge/🇬🇧_English-Active-0D9488?style=for-the-badge" alt="English (Active)" />
  </a>
  &nbsp;
  <a href="./README.pl.md">
    <img src="https://img.shields.io/badge/🇵🇱_Wersja_Polska-Kliknij_tutaj-1E293B?style=for-the-badge" alt="Wersja Polska" />
  </a>
</p>

[![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Clerk](https://img.shields.io/badge/Clerk-Auth-6C47FF?style=flat-square&logo=clerk&logoColor=white)](https://clerk.com/)
[![Replicate](https://img.shields.io/badge/Replicate-AI_Models-111111?style=flat-square)](https://replicate.com/)

</div>

---

## Overview

**Lingaway** is a full-stack language learning web application tailored for travelers and everyday communication. Users pick from **40 supported languages**, choose their CEFR level and travel goal, and generate personalized phrase courses complete with editorial vector illustrations, neural pronunciation, an adaptive AI language tutor, and five interactive practice games.

---

## Key Features

- **AI Course Generation & Continuation**
  - Generates personalized sets of natural phrases with phonetic transcription, usage context, and Polish topic labels via `openai/gpt-4.1-mini` on Replicate.
  - Creates text-free 1:1 editorial illustrations via `prunaai/flux-fast` with concurrency control and local storage.
  - **Course Continuation Modal** lets users append 5–20 brand-new, deduplicated phrases to any existing course with a custom topic and CEFR level (`A1`–`C2`).
- **Neural Text-to-Speech with Disk Caching**
  - On-demand pronunciation powered by `minimax/speech-2.8-turbo` (40+ languages) with deterministic SHA-256 disk caching (`public/uploads/audio/`) and concurrent request deduplication.
  - Supports normal (`1.0×`) and slow (`0.75×`) playback via `HTMLAudioElement.playbackRate` without extra API calls, plus automatic fallback to the browser Web Speech API when offline.
- **5 Interactive Learning Games**
  - **Flashcards** — active recall (native prompt → target reveal with phonetics, illustration, and normal/slow audio).
  - **Listening Gap-Filler & Dictation** — audio-driven fill-in-the-blank with diacritic-tolerant checking, spelling tips, and automatic dictation mode for single-word phrases.
  - **Sentence Builder** — word-tile scrambling with 2 course-sourced distractor words and automatic letter-anagram mode for single-word phrases.
  - **Match Pairs** — 5-pair rounds with combo streak tracking and instant pronunciation on match.
  - **Quick Quiz** — multiple-choice practice with a live direction switch (`Native → Target`, `Target → Native`, `Mixed`) and audio prompts.
  - Every game prioritizes unmastered phrases in shuffled order and ends with a **session summary** featuring accuracy, best streak, audio review of missed phrases, and a one-click **Retry missed** mode.
- **Adaptive AI Tutor**
  - Automatically detects and replies in the exact language of the user's message, returning structured JSON with concise replies, genuine error corrections, clickable conversation suggestions, and contextual encouragement.
- **40 Languages, Real Analytics & Material Design 3 UI**
  - Single-source-of-truth catalog of 40 languages with flags, native names, and speech locales.
  - Real PostgreSQL-backed profile statistics (mastery ratio, accuracy, active courses, 7-day activity, consecutive-day streak, achievements) and globally synced custom user avatars.
  - Responsive Material Design 3 interface with `Light / Dark / System` theming and offline course caching in `localStorage`.

---

## Architecture

```mermaid
flowchart LR
    Client["Next.js 16 App Router (React 19 + M3 UI)"]
    Auth["Clerk Auth (v7)"]
    API["Next.js Route Handlers (/api/*)"]
    DB["PostgreSQL (Prisma 7 + pg adapter)"]
    Replicate["Replicate API"]
    Cache["Local Media Cache (public/uploads/*)"]

    Client -->|"Protected Routes & Session"| Auth
    Client -->|"REST / JSON"| API
    API -->|"ensureDbUser + Queries"| DB
    API -->|"gpt-4.1-mini / flux-fast / speech-2.8-turbo"| Replicate
    API -->|"Save & Serve Images / MP3 / Avatars"| Cache
    Client -.->|"Offline Fallback"| WebSpeech["Browser Web Speech API"]
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js `16.5` (App Router, Turbopack), React `19.3`, TypeScript `5.9` |
| **Styling** | Tailwind CSS `4.3` (Material Design 3 semantic tokens), Lucide Icons |
| **Database & ORM** | PostgreSQL, Prisma `7.10` (`@prisma/adapter-pg`, `pg`) |
| **Authentication** | Clerk (`@clerk/nextjs` `7.15`, `@clerk/localizations`) |
| **AI Models (Replicate)** | `openai/gpt-4.1-mini` (text/tutor), `prunaai/flux-fast` (images), `minimax/speech-2.8-turbo` (neural TTS) |

---

## Project Structure

```text
├── prisma/
│   └── schema.prisma              # PostgreSQL schema (User, Course, GeneratedPhrase, Progress, etc.)
├── public/
│   └── uploads/                   # Cached AI images, neural TTS audio, and user avatars (gitignored)
└── src/
    ├── proxy.ts                   # Clerk route protection middleware
    ├── app/
    │   ├── layout.tsx             # Root layout (Clerk, M3 theme script, Snackbar & UserProfile providers)
    │   └── (pages)/
    │       ├── api/               # Route handlers (courses, generate-phrases, tts, chat, stats, setup)
    │       ├── course/[courseId]/ # Course dashboard, continuation modal, phrase list
    │       ├── flashcards/[courseId]/
    │       ├── gap-filler/[courseId]/
    │       ├── image-caption-game/[courseId]/   # Match Pairs
    │       ├── sentence-translator/[courseId]/  # Sentence Builder
    │       ├── translation-game/[courseId]/     # Quick Quiz
    │       ├── chatpage/          # AI Language Tutor
    │       ├── onboarding/        # Multi-step course generator
    │       └── profile/           # Real-time stats, achievements, avatar upload, theme settings
    ├── components/                # UI components, AppShell, GameShell, GameSummary, providers
    ├── lib/                       # prisma, ensureUser, replicate, speech, languages, gameUtils
    └── prompts/                   # Modular AI system & generation prompts (chat, phrases, images)
```

---

## Getting Started

### Prerequisites

- **Node.js** 20+
- **PostgreSQL** database
- **Clerk** application (publishable & secret keys)
- **Replicate** API token

### Installation

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Fill in your credentials in `.env` (see the table below).

3. **Generate Prisma client and push schema**
   ```bash
   npm run prisma:generate
   npm run prisma:push
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Next.js development server (Turbopack) |
| `npm run build` | Generate Prisma client and build for production |
| `npm run start` | Run the production server |
| `npm run lint` | Run ESLint across the repository |
| `npm run prisma:generate` | Regenerate Prisma Client (`src/generated/prisma`) |
| `npm run prisma:push` | Push Prisma schema to PostgreSQL |
| `npm run prisma:studio` | Open Prisma Studio database viewer |

---

## Environment Variables

| Variable | Required | Description |
| :--- | :---: | :--- |
| `DATABASE_URL` | Yes | PostgreSQL connection string (e.g. `postgresql://user:pass@localhost:5432/lingaway`) |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Clerk publishable key |
| `CLERK_SECRET_KEY` | Yes | Clerk secret key |
| `REPLICATE_API_TOKEN` | Yes | Replicate API token for text, image, and neural TTS models |
| `CLERK_WEBHOOK_SECRET` | No | Optional Svix secret for production Clerk user webhooks (`/api/webhooks/user`) |

---

## API Overview

| Method & Endpoint | Description |
| :--- | :--- |
| `POST /api/generate-phrases` | Generate a new AI phrase course with illustrations |
| `GET /api/courses` | List authenticated user's courses with real mastery progress |
| `GET / DELETE /api/courses/[courseId]` | Fetch course details + phrases, or delete a course and clean up orphaned data |
| `POST /api/courses/[courseId]/continue` | Generate and append 5–20 new deduplicated phrases to an existing course |
| `POST /api/phrases/[phraseId]/practice` | Record practice attempt and mastery state |
| `POST /api/tts` | Synthesize & disk-cache neural speech (`minimax/speech-2.8-turbo`) |
| `POST /api/chat` | Send message to the adaptive AI language tutor |
| `GET /api/languages` | Retrieve (and auto-seed) the 40-language catalog |
| `GET / POST /api/user/setup` | Auto-provision and retrieve the authenticated user profile |
| `GET /api/user/stats` | Compute real-time learning statistics, streaks, and achievements |
| `POST /api/update-profile-picture` | Upload and persist a custom user avatar |
