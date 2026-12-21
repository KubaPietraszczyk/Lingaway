export type LandingLocale = "pl" | "en";

export interface CarouselSlideCopy {
  id: "custom-course" | "five-games" | "natural-voice" | "ai-tutor" | "offline-trip";
  eyebrow: string;
  title: string;
  description: string;
  bullets: [string, string, string];
  cta: string;
}

export interface LandingCopy {
  nav: {
    preview: string;
    features: string;
    scenarios: string;
    howItWorks: string;
    faq: string;
    signIn: string;
    getStarted: string;
    openApp: string;
  };
  hero: {
    scrollHint: string;
    loadingFrames: string;
    fallbackBadge: string;
    mobileTag: string;
    mobileTitle: string;
    mobileSubtitle: string;
    mobileCta: string;
    beats: [
      { eyebrow: string; title: string; description: string },
      { eyebrow: string; title: string; description: string },
      { eyebrow: string; title: string; description: string },
    ];
  };
  preview: {
    badge: string;
    tabCourse: string;
    tabTutor: string;
    tabTrip: string;
    courseTitle: string;
    courseProgress: string;
    flipHint: string;
    flippedHint: string;
    listen: string;
    nextCard: string;
    tutorPrompt: string;
    tutorSampleUser: string;
    tutorSampleReply: string;
    tutorCorrection: string;
    tutorTryButton: string;
    tripBadge: string;
    tripTitle: string;
    tripReadiness: string;
    tripCta: string;
  };
  highlights: Array<{ value: string; label: string }>;
  carousel: {
    eyebrow: string;
    title: string;
    subtitle: string;
    prevLabel: string;
    nextLabel: string;
    slides: CarouselSlideCopy[];
  };
  scenarios: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: Array<{
      id: "cafe-france" | "hotel-italy" | "transit-japan" | "city-uk";
      countryCode: string;
      languageLabel: string;
      emoji: string;
      title: string;
      phrase: string;
      translation: string;
      description: string;
    }>;
  };
  steps: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: Array<{
      number: string;
      title: string;
      description: string;
    }>;
  };
  faq: {
    eyebrow: string;
    title: string;
    items: Array<{
      q: string;
      a: string;
    }>;
  };
  finalCta: {
    badge: string;
    title: string;
    subtitle: string;
    primary: string;
    primarySignedIn: string;
    secondary: string;
  };
  footer: {
    tagline: string;
    rights: string;
    links: {
      features: string;
      scenarios: string;
      howItWorks: string;
      faq: string;
      signIn: string;
      openApp: string;
    };
  };
}

export const LANDING_COPY: Record<LandingLocale, LandingCopy> = {
  pl: {
    nav: {
      preview: "Podgląd",
      features: "Możliwości",
      scenarios: "W podróży",
      howItWorks: "Jak to działa",
      faq: "FAQ",
      signIn: "Zaloguj się",
      getStarted: "Zacznij za darmo",
      openApp: "Otwórz aplikację",
    },
    hero: {
      scrollHint: "Przewiń, aby rozpocząć lot",
      loadingFrames: "Ładowanie sceny",
      fallbackBadge: "Tryb podglądu sceny (brak klatek w /public/frames)",
      mobileTag: "40 języków • Nauka szyta pod wyjazd",
      mobileTitle: "Mów pewnie od pierwszej minuty po wylądowaniu.",
      mobileSubtitle:
        "Lingaway zamienia kilka minut dziennie w realną swobodę w podróży — kursy pod Twoje sytuacje, naturalna wymowa, 5 wciągających gier i prywatny tutor 24/7.",
      mobileCta: "Rozpocznij za darmo",
      beats: [
        {
          eyebrow: "40 JĘZYKÓW ŚWIATA",
          title: "Każdy kierunek. Jeden cel: mówić pewnie od pierwszego dnia.",
          description:
            "Od hiszpańskiego i włoskiego po japoński, koreański czy grecki — uczysz się dokładnie tych zwrotów, których użyjesz na miejscu.",
        },
        {
          eyebrow: "ZERO PODRĘCZNIKOWEJ NUDY",
          title: "Tylko żywy język na lotnisko, hotel, kawiarnię i miasto.",
          description:
            "Zamiast suchych regułek — naturalne zwroty z wymową, ilustracjami i krótkimi grami, które same wchodzą do głowy.",
        },
        {
          eyebrow: "TWÓJ POKŁADOWY TRENER",
          title: "Ćwicz w samolocie — nawet bez internetu. Rozmawiaj bez stresu.",
          description:
            "Zapisz kurs na urządzeniu, odliczaj dni do wylotu i wejdź prosto do swojego centrum nauki.",
        },
      ],
    },
    preview: {
      badge: "Interaktywny podgląd • bez logowania",
      tabCourse: "Fiszki",
      tabTutor: "AI Tutor",
      tabTrip: "Wyjazd",
      courseTitle: "Polski → Hiszpański • Podróż",
      courseProgress: "14 / 20 opanowanych",
      flipHint: "Kliknij kartę, aby odkryć tłumaczenie",
      flippedHint: "Kliknij, aby wrócić na przód",
      listen: "Odsłuchaj",
      nextCard: "Następna",
      tutorPrompt: "Kliknij wiadomość, aby zobaczyć odpowiedź tutora:",
      tutorSampleUser: "Hola! Quiero un café con leche, por favor.",
      tutorSampleReply:
        "¡Perfecto! Tu frase es muy natural. En España también puedes decir «¿Me pones un café con leche?». ¿Te gustaría acompañarlo con algo dulce?",
      tutorCorrection: "Brak błędów — bardzo naturalna forma w kawiarni!",
      tutorTryButton: "Wyślij przykładową wiadomość",
      tripBadge: "Wylot za 12 dni",
      tripTitle: "Kierunek: Hiszpański",
      tripReadiness: "Gotowość przed wyjazdem: 70%",
      tripCta: "Przejdź do pełnej aplikacji",
    },
    highlights: [
      { value: "40+", label: "języków gotowych do nauki" },
      { value: "5", label: "wciągających trybów gier" },
      { value: "60 s", label: "do stworzenia własnego kursu" },
      { value: "Offline", label: "nauka nawet w samolocie" },
    ],
    carousel: {
      eyebrow: "DLACZEGO LINGAWAY",
      title: "Poznaj narzędzia, dzięki którym dogadasz się wszędzie.",
      subtitle:
        "Przewiń funkcje poniżej i zobacz, jak w kilka minut dziennie zbudujesz pewność siebie przed wyjazdem.",
      prevLabel: "Poprzednia funkcja",
      nextLabel: "Następna funkcja",
      slides: [
        {
          id: "custom-course",
          eyebrow: "PEŁNA PERSONALIZACJA",
          title: "Kurs dopasowany dokładnie do Twojej podróży",
          description:
            "Zapomnij o tłumaczeniu zdań typu „kot pije mleko”. Wybierasz swój język, poziom i tematy wyjazdu — a w minutę dostajesz gotowy zestaw praktycznych zwrotów, który możesz później rozbudowywać o kolejne lekcje.",
          bullets: [
            "40 języków świata i poziomy od absolutnego zera (A1) po pełną płynność (C2)",
            "Kilka tematów w jednym kursie — np. lotnisko, restauracja, hotel i zakupy naraz",
            "Jednym kliknięciem dopisujesz kolejne porcje słówek bez powtórek",
          ],
          cta: "Stwórz swój kurs",
        },
        {
          id: "five-games",
          eyebrow: "NAUKA PRZEZ PRAKTYKĘ",
          title: "5 różnorodnych gier, które naprawdę utrwalają pamięć",
          description:
            "Zamiast biernie czytać listy słówek, aktywnie z nich korzystasz. Każda gra ćwiczy inną umiejętność — od słuchania i pisowni, przez budowanie zdań, po błyskawiczne kojarzenie znaczeń.",
          bullets: [
            "Fiszki, dyktando ze słuchu, rozsypanka z pułapkami, łączenie par i szybki quiz",
            "Podsumowanie po każdej rundzie z listą trudnych zwrotów do natychmiastowej poprawy",
            "Globalna „Powtórka trudnych zwrotów” zbiera słabsze punkty ze wszystkich kursów",
          ],
          cta: "Wypróbuj gry za darmo",
        },
        {
          id: "natural-voice",
          eyebrow: "OSŁUCHANIE Z AKCENTEM",
          title: "Naturalny głos jak od lokalsa — także w zwolnionym tempie",
          description:
            "Najtrudniej w podróży jest zrozumieć szybką mowę na żywo. Dlatego każdy zwrot odsłuchasz naturalnym, wyraźnym głosem — w normalnym tempie albo wolniej (0.75×), żeby wyłapać każdą sylabę.",
          bullets: [
            "Autentyczna wymowa i intonacja dopasowana do ponad 40 języków",
            "Tryb zwolnionego odsłuchu 0.75× jednym kliknięciem",
            "Czytelny zapis wymowy pod każdym zwrotem na start",
          ],
          cta: "Posłuchaj w aplikacji",
        },
        {
          id: "ai-tutor",
          eyebrow: "ROZMOWA BEZ STRESU",
          title: "Twój cierpliwy tutor dostępny o każdej porze dnia i nocy",
          description:
            "Przećwicz zamawianie obiadu, meldunek w hotelu albo small talk zanim staniesz twarzą w twarz z obsługą. Tutor odpowiada dokładnie w języku, w którym do niego piszesz, delikatnie poprawia błędy i podsuwa naturalne zwroty.",
          bullets: [
            "Pamięta kontekst całej rozmowy i historię między sesjami",
            "Wskazuje wyłącznie realne błędy z prostym wyjaśnieniem",
            "Podsuwa gotowe odpowiedzi do kliknięcia, gdy zabraknie Ci słowa",
          ],
          cta: "Porozmawiaj z Tutorem",
        },
        {
          id: "offline-trip",
          eyebrow: "STWORZONE DO PODRÓŻY",
          title: "Odliczaj dni do wylotu i ćwicz na pokładzie bez Wi-Fi",
          description:
            "Ustaw datę swojej podróży i obserwuj, jak rośnie Twoja gotowość językowa. Zapisz cały kurs na urządzeniu przed wejściem do samolotu i wykorzystaj czas lotu na ostatnią powtórkę.",
          bullets: [
            "Licznik dni do wylotu i pasek gotowości w języku kraju docelowego",
            "Zapisywanie kursów offline jednym kliknięciem na telefonie lub laptopie",
            "Prawdziwe statystyki: seria dni, wykres z 7 dni i realny czas w grach",
          ],
          cta: "Zaplanuj swoją naukę",
        },
      ],
    },
    scenarios: {
      eyebrow: "PRAWDZIWE SYTUACJE",
      title: "Na każdą chwilę Twojego wyjazdu.",
      subtitle:
        "Zamiast nerwowo szukać w translatorze przy ladzie — odpowiadasz z uśmiechem.",
      items: [
        {
          id: "cafe-france",
          countryCode: "fr",
          languageLabel: "Francuski",
          emoji: "🥐",
          title: "Kawiarnia w Paryżu",
          phrase: "„L’addition, s’il vous plaît.”",
          translation: "Poproszę o rachunek.",
          description:
            "Zamówisz poranną kawę, zapytasz o składniki i poprosisz o rachunek jak stały bywalec.",
        },
        {
          id: "hotel-italy",
          countryCode: "it",
          languageLabel: "Włoski",
          emoji: "🏨",
          title: "Meldunek w Rzymie",
          phrase: "„Ho una prenotazione a nome…”",
          translation: "Mam rezerwację na nazwisko…",
          description:
            "Sprawny check-in w hotelu, prośba o późniejszy wymeldunek i polecenia najlepszej trattorii.",
        },
        {
          id: "transit-japan",
          countryCode: "jp",
          languageLabel: "Japoński",
          emoji: "🚄",
          title: "Kolej i metro w Tokio",
          phrase: "„駅はどこですか？ (Eki wa doko desu ka?)”",
          translation: "Gdzie jest stacja?",
          description:
            "Bez stresu kupisz bilet, trafisz na właściwy peron i spytasz o przesiadkę.",
        },
        {
          id: "city-uk",
          countryCode: "gb",
          languageLabel: "Angielski",
          emoji: "🛍️",
          title: "Zakupy i miasto w Londynie",
          phrase: "„Could I pay by contactless, please?”",
          translation: "Czy mogę zapłacić zbliżeniowo?",
          description:
            "Zapytasz o rozmiar, cenę, drogę do centrum i zamienisz kilka miłych zdań z mieszkańcami.",
        },
      ],
    },
    steps: {
      eyebrow: "JAK TO DZIAŁA",
      title: "Od pomysłu na wyjazd do swobodnej rozmowy w 3 krokach.",
      subtitle: "Bez testów wstępnych, abonamentów i zbędnych formalności.",
      items: [
        {
          number: "01",
          title: "Powiedz, dokąd i po co lecisz",
          description:
            "Wybierz język (spośród 40), swój poziom i tematy, które naprawdę Cię dotyczą — od lotniska po restaurację i zakupy.",
        },
        {
          number: "02",
          title: "Odbierz gotowy, spersonalizowany kurs",
          description:
            "W minutę dostajesz zestaw naturalnych zwrotów z autorską oprawą wizualną, wymową i jasnym kontekstem użycia.",
        },
        {
          number: "03",
          title: "Ćwicz po 5–10 minut dziennie",
          description:
            "Utrwalaj materiał w 5 grach, trenuj rozmówki z Tutorem i leć na wakacje z gotowym kursem offline w kieszeni.",
        },
      ],
    },
    faq: {
      eyebrow: "CZĘSTE PYTANIA",
      title: "Wszystko, co warto wiedzieć przed startem.",
      items: [
        {
          q: "Czy mogę korzystać z Lingaway, jeśli zaczynam kompletnie od zera?",
          a: "Tak! Wybierasz poziom A1 (początkujący), a aplikacja układa krótkie, konkretne zwroty z czytelnym zapisem wymowy i wolniejszym odsłuchem 0.75×.",
        },
        {
          q: "Czy nauka działa w samolocie bez dostępu do internetu?",
          a: "Tak — każdy kurs możesz zapisać offline jednym kliknięciem na stronie kursu. W trybie offline nadal przeglądasz zwroty i ćwiczysz w grach.",
        },
        {
          q: "Co jeśli opanuję już swój kurs i będę chcieć więcej słówek?",
          a: "Na stronie każdego kursu klikasz „Kontynuuj kurs”, wybierasz nowy temat, poziom i liczbę zwrotów (5–20), a nowe wyrażenia dopisują się bez duplikatów.",
        },
        {
          q: "Ile języków mogę się uczyć jednocześnie?",
          a: "Do wyboru masz 40 języków i nie ma limitu kursów — możesz równolegle przygotowywać się np. do weekendu we Włoszech i wyjazdu służbowego po angielsku.",
        },
      ],
    },
    finalCta: {
      badge: "Zacznij w 60 sekund",
      title: "Twoja następna podróż będzie brzmiała zupełnie inaczej.",
      subtitle:
        "Stwórz swój pierwszy spersonalizowany kurs za darmo i przekonaj się, jak szybko zaczniesz mówić pewnie.",
      primary: "Stwórz pierwszy kurs",
      primarySignedIn: "Przejdź do moich kursów",
      secondary: "Mam już konto",
    },
    footer: {
      tagline: "Ucz się żywego języka przed każdą podróżą.",
      rights: "Lingaway. Wszystkie prawa zastrzeżone.",
      links: {
        features: "Możliwości",
        scenarios: "W podróży",
        howItWorks: "Jak to działa",
        faq: "FAQ",
        signIn: "Logowanie",
        openApp: "Aplikacja",
      },
    },
  },
  en: {
    nav: {
      preview: "Preview",
      features: "Features",
      scenarios: "On the trip",
      howItWorks: "How it works",
      faq: "FAQ",
      signIn: "Sign in",
      getStarted: "Start free",
      openApp: "Open app",
    },
    hero: {
      scrollHint: "Scroll to start the flight",
      loadingFrames: "Loading scene",
      fallbackBadge: "Preview scene mode (add WebP frames to /public/frames)",
      mobileTag: "40 Languages • Built for Travelers",
      mobileTitle: "Speak with confidence from the moment you land.",
      mobileSubtitle:
        "Lingaway turns a few minutes a day into real travel fluency — custom courses for your trip, natural voice audio, 5 engaging games, and a 24/7 personal tutor.",
      mobileCta: "Start learning free",
      beats: [
        {
          eyebrow: "40 GLOBAL LANGUAGES",
          title: "Any destination. One goal: speak confidently from day one.",
          description:
            "From Spanish and Italian to Japanese, Korean, or Greek — learn the exact phrases you will actually use on the ground.",
        },
        {
          eyebrow: "ZERO TEXTBOOK FLUFF",
          title: "Real everyday language for airports, cafés, hotels, and cities.",
          description:
            "Skip dry grammar drills — get natural expressions with crystal-clear audio, custom artwork, and games that stick.",
        },
        {
          eyebrow: "YOUR IN-FLIGHT COACH",
          title: "Practice on the plane — even offline. Chat without awkwardness.",
          description:
            "Save your course for the flight, count down to takeoff, and jump straight into your personal workspace.",
        },
      ],
    },
    preview: {
      badge: "Interactive preview • no sign-in required",
      tabCourse: "Flashcards",
      tabTutor: "AI Tutor",
      tabTrip: "Trip",
      courseTitle: "English → Spanish • Travel",
      courseProgress: "14 / 20 mastered",
      flipHint: "Click card to reveal translation",
      flippedHint: "Click to flip back",
      listen: "Listen",
      nextCard: "Next",
      tutorPrompt: "Click below to see an instant tutor reply:",
      tutorSampleUser: "Hola! Quiero un café con leche, por favor.",
      tutorSampleReply:
        "¡Perfecto! Very natural phrasing. In Spain you can also say «¿Me pones un café con leche?». Would you like to order something sweet with it?",
      tutorCorrection: "No errors — sounds natural in any Spanish café!",
      tutorTryButton: "Send sample message",
      tripBadge: "Departure in 12 days",
      tripTitle: "Destination: Spanish",
      tripReadiness: "Pre-trip readiness: 70%",
      tripCta: "Open full app",
    },
    highlights: [
      { value: "40+", label: "languages ready to learn" },
      { value: "5", label: "engaging practice games" },
      { value: "60 s", label: "to build your custom course" },
      { value: "Offline", label: "practice even on a flight" },
    ],
    carousel: {
      eyebrow: "WHY LINGAWAY",
      title: "Everything you need to feel at home anywhere in the world.",
      subtitle:
        "Browse the features below and see how just a few minutes a day gets you trip-ready.",
      prevLabel: "Previous feature",
      nextLabel: "Next feature",
      slides: [
        {
          id: "custom-course",
          eyebrow: "TAILORED TO YOU",
          title: "A course built around your exact destination and plans",
          description:
            "Forget memorizing pointless sentences you will never say. Pick your language, level, and travel topics — in a minute you get a focused phrasebook you can expand anytime.",
          bullets: [
            "40 world languages and levels from complete beginner (A1) to fluent (C2)",
            "Mix multiple topics in one course — airport, dining, hotel, and shopping",
            "Add fresh batches of phrases anytime with zero duplicates",
          ],
          cta: "Build your course",
        },
        {
          id: "five-games",
          eyebrow: "LEARN BY DOING",
          title: "5 addictive games that lock phrases into long-term memory",
          description:
            "Instead of passively skimming word lists, you actively recall, listen, build sentences, and match pairs. Every session adapts to what you still need to master.",
          bullets: [
            "Flashcards, listening dictation, sentence builder with traps, match pairs & quick quiz",
            "End-of-round summaries with one-click retry for missed phrases",
            "Cross-course review mode that surfaces tricky phrases automatically",
          ],
          cta: "Try the games free",
        },
        {
          id: "natural-voice",
          eyebrow: "TRAIN YOUR EAR",
          title: "Natural local pronunciation — including 0.75× slow playback",
          description:
            "Understanding fast native speech is the hardest part of traveling. Hear every phrase spoken clearly at natural speed or slowed down to 0.75× so you catch every syllable.",
          bullets: [
            "Clear, natural voices and accents across 40+ languages",
            "One-tap 0.75× slow playback for tricky words",
            "Easy-to-read phonetic guide right under every phrase",
          ],
          cta: "Hear it in action",
        },
        {
          id: "ai-tutor",
          eyebrow: "STRESS-FREE SPEAKING",
          title: "Your patient 24/7 language partner — zero judgment",
          description:
            "Rehearse ordering dinner, checking in, or making small talk before you arrive. Your tutor replies in the exact language you write in, gently corrects mistakes, and suggests natural phrasing.",
          bullets: [
            "Remembers your full conversation across turns and sessions",
            "Only flags real mistakes with clear, friendly explanations",
            "Offers clickable follow-up replies whenever you get stuck",
          ],
          cta: "Chat with the Tutor",
        },
        {
          id: "offline-trip",
          eyebrow: "MADE FOR TRAVEL",
          title: "Count down to takeoff and practice mid-flight without Wi-Fi",
          description:
            "Set your departure date and watch your readiness climb day by day. Save your course offline before boarding and turn flight time into effortless last-minute practice.",
          bullets: [
            "Live trip countdown and destination readiness bar on your home screen",
            "One-click offline course saving on desktop or mobile",
            "Honest progress tracking: streaks, 7-day activity chart, and real practice time",
          ],
          cta: "Plan your trip prep",
        },
      ],
    },
    scenarios: {
      eyebrow: "REAL MOMENTS",
      title: "Ready for every moment of your trip.",
      subtitle:
        "No more awkwardly holding up a translation app at the counter — speak naturally.",
      items: [
        {
          id: "cafe-france",
          countryCode: "fr",
          languageLabel: "French",
          emoji: "🥐",
          title: "Parisian café",
          phrase: "“L’addition, s’il vous plaît.”",
          translation: "The bill, please.",
          description:
            "Order coffee and pastries, ask about ingredients, and pay like a local regular.",
        },
        {
          id: "hotel-italy",
          countryCode: "it",
          languageLabel: "Italian",
          emoji: "🏨",
          title: "Check-in in Rome",
          phrase: "“Ho una prenotazione a nome…”",
          translation: "I have a reservation under…",
          description:
            "Breeze through hotel check-in, ask for late checkout, and get local dining tips.",
        },
        {
          id: "transit-japan",
          countryCode: "jp",
          languageLabel: "Japanese",
          emoji: "🚄",
          title: "Transit in Tokyo",
          phrase: "“駅はどこですか？ (Eki wa doko desu ka?)”",
          translation: "Where is the station?",
          description:
            "Buy train tickets, find your platform, and ask for transfers without stress.",
        },
        {
          id: "city-uk",
          countryCode: "gb",
          languageLabel: "English",
          emoji: "🛍️",
          title: "Shopping in London",
          phrase: "“Could I pay by contactless, please?”",
          translation: "Natural everyday British phrasing",
          description:
            "Ask for sizes, directions, and card payments while connecting warmly with locals.",
        },
      ],
    },
    steps: {
      eyebrow: "HOW IT WORKS",
      title: "From booking your flight to confident conversations in 3 steps.",
      subtitle: "No placement tests, no paywalls — start learning immediately.",
      items: [
        {
          number: "01",
          title: "Tell us where you're headed",
          description:
            "Choose from 40 languages, set your level, and pick the situations that matter most for your trip.",
        },
        {
          number: "02",
          title: "Get your custom travel course",
          description:
            "Within a minute, unlock natural phrases with custom illustrations, pronunciation, and clear context.",
        },
        {
          number: "03",
          title: "Practice 5–10 minutes a day",
          description:
            "Lock phrases in with 5 games, rehearse with your tutor, and board your flight with offline access.",
        },
      ],
    },
    faq: {
      eyebrow: "COMMON QUESTIONS",
      title: "Everything you need to know before you start.",
      items: [
        {
          q: "Can I use Lingaway as a complete beginner?",
          a: "Absolutely. Choose A1 (Beginner) and Lingaway builds short, essential phrases with phonetic guides and 0.75× slow playback.",
        },
        {
          q: "Does it really work on a plane without Wi-Fi?",
          a: "Yes — tap “Save offline” on any course before boarding to keep your phrases accessible without an internet connection.",
        },
        {
          q: "What if I finish my course and want more vocabulary?",
          a: "Open your course and tap “Continue course” to pick a new topic, level, and count (5–20) — fresh phrases are added with zero duplicates.",
        },
        {
          q: "How many languages can I learn at once?",
          a: "You can choose from 40 languages and create as many courses as you like — perfect for multi-country trips.",
        },
      ],
    },
    finalCta: {
      badge: "Start in 60 seconds",
      title: "Your next trip will sound completely different.",
      subtitle:
        "Build your first personalized travel course for free and feel the difference from day one.",
      primary: "Create your first course",
      primarySignedIn: "Go to my courses",
      secondary: "I already have an account",
    },
    footer: {
      tagline: "Learn real travel language before every trip.",
      rights: "Lingaway. All rights reserved.",
      links: {
        features: "Features",
        scenarios: "On the trip",
        howItWorks: "How it works",
        faq: "FAQ",
        signIn: "Sign in",
        openApp: "App",
      },
    },
  },
};
