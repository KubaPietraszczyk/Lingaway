"use client";

import React, { useState } from "react";
import { Quote, RefreshCw } from "lucide-react";

const LANGUAGE_QUOTES: readonly string[] = [
  "„Posiadać drugi język to posiadać drugą duszę.” — Karol Wielki",
  "„Jeden język stawia Cię na korytarzu życia. Dwa języki otwierają każde drzwi.” — Frank Smith",
  "„Nauka innego języka to nauka innego sposobu myślenia o rzeczach.” — Flora Lewis",
  "„Język jest mapą drogową kultury.” — Rita Mae Brown",
  "„Granice mojego języka oznaczają granice mojego świata.” — Ludwig Wittgenstein",
  "„Ile języków znasz, tyle razy jesteś człowiekiem.” — Johann Wolfgang von Goethe",
  "„Jeśli rozmawiasz z człowiekiem w języku, który rozumie, trafiasz do jego głowy. Jeśli mówisz w jego ojczystym języku, trafiasz do jego serca.” — Nelson Mandela",
  "„Inny język to inna wizja życia.” — Federico Fellini",
  "„Nigdy nie możesz zrozumieć jednego języka, dopóki nie zrozumiesz co najmniej dwóch.” — Geoffrey Willans",
  "„Kto nie zna języków obcych, ten nic nie wie o swoim własnym.” — Johann Wolfgang von Goethe",
  "„Język kształtuje sposób, w jaki myślimy, i określa, o czym potrafimy myśleć.” — Benjamin Lee Whorf",
  "„Nauka języka to nie wyścig, lecz codzienna podróż po kilka minut.” — Przysłowie poliglotów",
  "„Błędy są dowodem na to, że próbujesz mówić, a nie tylko się uczyć.” — Przysłowie językowe",
  "„Każde nowe słowo to klucz do nowej rozmowy w nowym miejscu na świecie.” — Anonim",
  "„Podróżowanie uczy skromności, a język otwiera drzwi do serc mieszkańców.” — Anonim",
  "„Zmień swój język, a zmienisz swoje myśli.” — Karl Albrecht",
  "„Najlepszy czas na naukę języka był dziesięć lat temu. Drugi najlepszy czas jest dzisiaj.” — Przysłowie",
  "„Język to najbardziej żywe muzeum ludzkiej historii.” — Oliver Wendell Holmes",
  "„Słowa są biletami, które działają w każdym kraju — wystarczy je wypowiedzieć.” — Anonim",
  "„Nie bój się mówić z akcentem — akcent oznacza, że znasz więcej niż jeden język.” — Amy Chua",
  "„Każdy język to okno, przez które świat wygląda inaczej.” — Przysłowie chińskie",
  "„Regularne 10 minut dziennie daje więcej niż 3 godziny raz w miesiącu.” — Zasada mikro-nawyków",
  "„Gdy uczysz się języka, nie zapamiętujesz reguł — budujesz nowe nawyki.” — Anonim",
  "„Uśmiech i kilka słów w lokalnym języku potrafią zdziałać cuda w każdej podróży.” — Anonim",
  "„Mówienie w obcym języku to sztuka odwagi, nie perfekcji.” — Anonim",
  "„Wiedza o językach jest bramą do mądrości.” — Roger Bacon",
  "„Uczyć się języka to mieć jedno okno więcej, przez które można patrzeć na świat.” — Przysłowie chińskie",
  "„Słuchanie to połowa mówienia — im więcej słyszysz, tym naturalniej mówisz.” — Anonim",
  "„Każdy rodzimy użytkownik języka kiedyś nie znał ani jednego słowa.” — Anonim",
  "„Język to most między tym, kim jesteś, a tym, kogo dopiero poznasz.” — Anonim",
];

function getInitialIndex(): number {
  const now = new Date();
  const dayOfYear = Math.floor(
    (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86_400_000
  );
  return dayOfYear % LANGUAGE_QUOTES.length;
}

const DailyQuote = () => {
  const [index, setIndex] = useState<number>(getInitialIndex);

  const handleNext = () => {
    setIndex((prev) => {
      let next = Math.floor(Math.random() * LANGUAGE_QUOTES.length);
      if (next === prev) {
        next = (prev + 1) % LANGUAGE_QUOTES.length;
      }
      return next;
    });
  };

  return (
    <article className="bg-surface-container-low border border-outline-variant/40 rounded-2xl p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-primary">
          <span className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
            <Quote className="w-4 h-4" aria-hidden="true" />
          </span>
          <h3 className="text-sm font-medium text-on-surface">Cytat dnia</h3>
        </div>
        <button
          type="button"
          onClick={handleNext}
          aria-label="Wylosuj inny cytat"
          title="Losuj inny cytat"
          className="m3-state-layer inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium text-on-surface-variant hover:text-primary hover:bg-surface-container-high transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Inny</span>
        </button>
      </div>
      <p className="text-sm leading-6 text-on-surface-variant pl-3 border-l-2 border-primary">
        {LANGUAGE_QUOTES[index]}
      </p>
    </article>
  );
};

export default DailyQuote;
