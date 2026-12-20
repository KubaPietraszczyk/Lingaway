<div align="center">

# Lingaway

**Platforma do nauki języków w podróży wspierana przez AI**

<p>
  <a href="./README.md">
    <img src="https://img.shields.io/badge/🇬🇧_English_Version-Click_here-1E293B?style=for-the-badge" alt="English Version" />
  </a>
  &nbsp;
  <a href="./README.pl.md">
    <img src="https://img.shields.io/badge/🇵🇱_Polski-Aktywny-0D9488?style=for-the-badge" alt="Polski (Aktywny)" />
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

## O projekcie

**Lingaway** to full-stackowa aplikacja webowa do praktycznej nauki języków obcych przed podróżą i na co dzień. Użytkownik wybiera jeden z **40 obsługiwanych języków**, swój poziom CEFR oraz cel wyjazdu, a aplikacja generuje spersonalizowany kurs zwrotów z ilustracjami wektorowymi, neuronowym lektorem, adaptacyjnym tutorem AI oraz pięcioma interaktywnymi grami językowymi.

---

## Główne funkcje

- **Generowanie i kontynuacja kursów z AI**
  - Tworzenie naturalnych zestawów zwrotów z transkrypcją fonetyczną, kontekstem użycia i polskimi etykietami tematycznymi przy użyciu `openai/gpt-4.1-mini` (Replicate).
  - Generowanie spójnych, pozbawionych tekstu ilustracji 1:1 przez `prunaai/flux-fast` z limitem współbieżności i lokalnym zapisem.
  - **Panel kontynuacji kursu** pozwala dopisać 5–20 nowych, niepowtarzających się zwrotów do dowolnego istniejącego kursu z wyborem tematu i poziomu CEFR (`A1`–`C2`).
- **Neuronowy lektor (TTS) z lokalnym cache’em**
  - Synteza wymowy on-demand przez `minimax/speech-2.8-turbo` (40+ języków) z deterministycznym cache’em SHA-256 na dysku (`public/uploads/audio/`) oraz deduplikacją równoległych kliknięć.
  - Obsługa normalnego (`1.0×`) i wolniejszego (`0.75×`) tempa przez `HTMLAudioElement.playbackRate` bez ponownego wywoływania API, z automatycznym fallbackiem do Web Speech API przeglądarki w trybie offline.
- **5 interaktywnych gier językowych**
  - **Fiszki** — aktywne przypominanie (polski zwrot → tłumaczenie z fonetyką, ilustracją i odsłuchem w normalnym/wolnym tempie).
  - **Uzupełnij luki i słuchaj** — ćwiczenie ze słuchu z tolerancją znaków diakrytycznych, podpowiedzią poprawnej pisowni i automatycznym trybem dyktanda dla zwrotów 1-wyrazowych.
  - **Ułóż zdanie** — rozsypanka wyrazowa z 2 słowami-pułapkami z innych fraz kursu oraz tryb rozsypanki literowej dla pojedynczych słów.
  - **Połącz pary** — rundy po 5 par z licznikiem serii i natychmiastowym odsłuchem wymowy po trafieniu.
  - **Szybki quiz** — quiz wielokrotnego wyboru z przełącznikiem kierunku (`PL → Obcy`, `Obcy → PL`, `Mieszany`) i odsłuchem w pytaniach z języka obcego.
  - Każda gra losowo układa sesję z priorytetem nieopanowanych zwrotów i kończy się **ekranem podsumowania** ze skutecznością, najlepszą serią, odsłuchem błędnych fraz i przyciskiem **„Powtórz błędne”**.
- **Adaptacyjny Tutor AI**
  - Automatycznie rozpoznaje język wiadomości użytkownika i odpowiada w tym samym języku, zwracając ustrukturyzowany JSON ze zwięzłą odpowiedzią, realnymi poprawkami błędów, klikalnymi propozycjami kontynuacji i konkretną zachętą.
- **40 języków, prawdziwe statystyki i Material Design 3**
  - Jedno źródło prawdy dla 40 języków (flagi, nazwy polskie/angielskie/natywne, locale wymowy).
  - Rzeczywiste statystyki w profilu liczone wprost z PostgreSQL (opanowanie zwrotów, skuteczność, aktywne kursy, aktywność z ostatnich 7 dni, seria dni, osiągnięcia) oraz globalnie synchronizowane avatary.
  - Responsywny interfejs Material Design 3 z motywem `Jasny / Ciemny / Systemowy` i zapisem kursów do trybu offline (`localStorage`).

---

## Architektura

```mermaid
flowchart LR
    Client["Next.js 16 App Router (React 19 + M3 UI)"]
    Auth["Clerk Auth (v7)"]
    API["Next.js Route Handlers (/api/*)"]
    DB["PostgreSQL (Prisma 7 + pg adapter)"]
    Replicate["Replicate API"]
    Cache["Lokalny cache mediów (public/uploads/*)"]

    Client -->|"Chronione trasy i sesja"| Auth
    Client -->|"REST / JSON"| API
    API -->|"ensureDbUser + zapytania"| DB
    API -->|"gpt-4.1-mini / flux-fast / speech-2.8-turbo"| Replicate
    API -->|"Zapis i serwowanie obrazków / MP3 / avatarów"| Cache
    Client -.->|"Fallback offline"| WebSpeech["Web Speech API przeglądarki"]
```

---

## Stack technologiczny

| Warstwa | Technologia |
| :--- | :--- |
| **Framework** | Next.js `16.5` (App Router, Turbopack), React `19.3`, TypeScript `5.9` |
| **Stylowanie** | Tailwind CSS `4.3` (tokeny semantyczne Material Design 3), Lucide Icons |
| **Baza danych i ORM** | PostgreSQL, Prisma `7.10` (`@prisma/adapter-pg`, `pg`) |
| **Uwierzytelnianie** | Clerk (`@clerk/nextjs` `7.15`, `@clerk/localizations`) |
| **Modele AI (Replicate)** | `openai/gpt-4.1-mini` (tekst/tutor), `prunaai/flux-fast` (ilustracje), `minimax/speech-2.8-turbo` (neuronowy TTS) |

---

## Struktura projektu

```text
├── prisma/
│   └── schema.prisma              # Schemat PostgreSQL (User, Course, GeneratedPhrase, Progress itd.)
├── public/
│   └── uploads/                   # Cache ilustracji AI, audio TTS i avatarów (w .gitignore)
└── src/
    ├── proxy.ts                   # Middleware ochrony tras (Clerk)
    ├── app/
    │   ├── layout.tsx             # Główny layout (Clerk, motyw M3, Snackbar i UserProfileProvider)
    │   └── (pages)/
    │       ├── api/               # Endpointy API (courses, generate-phrases, tts, chat, stats, setup)
    │       ├── course/[courseId]/ # Widok kursu, modal kontynuacji, lista zwrotów
    │       ├── flashcards/[courseId]/
    │       ├── gap-filler/[courseId]/
    │       ├── image-caption-game/[courseId]/   # Połącz pary
    │       ├── sentence-translator/[courseId]/  # Ułóż zdanie
    │       ├── translation-game/[courseId]/     # Szybki quiz
    │       ├── chatpage/          # AI Tutor
    │       ├── onboarding/        # Kreator nowego kursu
    │       └── profile/           # Statystyki, osiągnięcia, upload avatara, motyw
    ├── components/                # Komponenty UI, AppShell, GameShell, GameSummary, providery
    ├── lib/                       # prisma, ensureUser, replicate, speech, languages, gameUtils
    └── prompts/                   # Modułowe prompty AI (chat, phrases, images)
```

---

## Uruchomienie lokalne

### Wymagania wstępne

- **Node.js** 20+
- Baza danych **PostgreSQL**
- Konto **Clerk** (klucz publiczny i tajny)
- Token **Replicate API**

### Instalacja

1. **Zainstaluj zależności**
   ```bash
   npm install
   ```

2. **Skonfiguruj zmienne środowiskowe**
   ```bash
   cp .env.example .env
   ```
   Uzupełnij dane dostępowe w pliku `.env` (tabela poniżej).

3. **Wygeneruj klienta Prisma i wypchnij schemat do bazy**
   ```bash
   npm run prisma:generate
   npm run prisma:push
   ```

4. **Uruchom serwer deweloperski**
   ```bash
   npm run dev
   ```
   Otwórz [http://localhost:3000](http://localhost:3000) w przeglądarce.

### Dostępne skrypty

| Polecenie | Opis |
| :--- | :--- |
| `npm run dev` | Uruchamia serwer deweloperski Next.js (Turbopack) |
| `npm run build` | Generuje klienta Prisma i buduje wersję produkcyjną |
| `npm run start` | Uruchamia zbudowany serwer produkcyjny |
| `npm run lint` | Uruchamia ESLint dla całego projektu |
| `npm run prisma:generate` | Regeneruje klienta Prisma (`src/generated/prisma`) |
| `npm run prisma:push` | Synchronizuje schemat Prisma z bazą PostgreSQL |
| `npm run prisma:studio` | Otwiera podgląd bazy w Prisma Studio |

---

## Zmienne środowiskowe

| Zmienna | Wymagana | Opis |
| :--- | :---: | :--- |
| `DATABASE_URL` | Tak | Connection string do PostgreSQL (np. `postgresql://user:pass@localhost:5432/lingaway`) |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Tak | Klucz publiczny aplikacji Clerk |
| `CLERK_SECRET_KEY` | Tak | Klucz tajny aplikacji Clerk |
| `REPLICATE_API_TOKEN` | Tak | Token API Replicate dla modeli tekstowych, graficznych i TTS |
| `CLERK_WEBHOOK_SECRET` | Nie | Opcjonalny sekret Svix dla webhooków Clerka na produkcji (`/api/webhooks/user`) |

---

## Przegląd API

| Metoda i ścieżka | Opis |
| :--- | :--- |
| `POST /api/generate-phrases` | Generuje nowy kurs zwrotów AI wraz z ilustracjami |
| `GET /api/courses` | Zwraca listę kursów użytkownika z realnym postępem opanowania |
| `GET / DELETE /api/courses/[courseId]` | Pobiera szczegóły i zwroty kursu lub usuwa kurs wraz z osieroconymi danymi |
| `POST /api/courses/[courseId]/continue` | Generuje i dopisuje 5–20 nowych unikalnych zwrotów do kursu |
| `POST /api/phrases/[phraseId]/practice` | Zapisuje wynik powtórki i status opanowania zwrotu |
| `POST /api/tts` | Syntezuje i cache’uje na dysku wymowę (`minimax/speech-2.8-turbo`) |
| `POST /api/chat` | Obsługuje rozmowę z adaptacyjnym tutorem AI |
| `GET /api/languages` | Zwraca (i automatycznie seeduje) katalog 40 języków |
| `GET / POST /api/user/setup` | Automatycznie tworzy i zwraca profil zalogowanego użytkownika |
| `GET /api/user/stats` | Oblicza rzeczywiste statystyki nauki, serię dni i osiągnięcia |
| `POST /api/update-profile-picture` | Zapisuje własne zdjęcie profilowe użytkownika |
