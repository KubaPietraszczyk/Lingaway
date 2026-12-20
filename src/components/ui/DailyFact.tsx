"use client";

import React, { useState } from "react";
import { Lightbulb, RefreshCw } from "lucide-react";

const LANGUAGE_FACTS: readonly string[] = [
  "Hiszpański jest drugim najpopularniejszym językiem świata pod względem liczby rodzimych użytkowników — wyprzedza go tylko mandaryński.",
  "Na świecie używa się obecnie ponad 7 100 żywych języków, z czego niemal połowa jest zagrożona wyginięciem.",
  "Słowo „alfabet” pochodzi od dwóch pierwszych liter greckiego alfabetu: alfa (α) i beta (β).",
  "Język chiński nie ma alfabetu — opiera się na tysiącach znaków (hanzi), z których każdy reprezentuje sylabę i znaczenie.",
  "W języku japońskim używa się równolegle aż trzech systemów pisma: hiragany, katakany i zapożyczonych z Chin znaków kanji.",
  "Papua-Nowa Gwinea to najbardziej zróżnicowany językowo kraj na świecie — mówi się tam w ponad 840 językach.",
  "Język baskijski (euskara) jest językiem izolowanym — nie jest spokrewniony z żadnym innym znanym językiem na Ziemi.",
  "W języku koreańskim alfabet hangul został zaprojektowany naukowo w XV wieku tak, by kształt liter odwzorowywał ułożenie narządów mowy.",
  "Język niemiecki słynie ze słów złożonych — najdłuższe używane słowa potrafią mieć ponad 60 liter.",
  "W języku arabskim tekst pisze się od prawej do lewej, ale liczby zapisuje się od lewej do prawej.",
  "Język fiński ma aż 15 przypadków gramatycznych, ale nie ma w ogóle rodzaju gramatycznego (brak podziału na „on” i „ona”).",
  "W języku szwedzkim słowo „lagom” oznacza „w sam raz — ani za dużo, ani za mało” i nie ma jednowyrazowego odpowiednika po polsku.",
  "Portugalski jest językiem urzędowym w 9 krajach na 4 kontynentach, a najwięcej jego użytkowników mieszka w Brazylii.",
  "Język angielski zapożyczył ponad 60% swojego słownictwa z francuskiego i łaciny.",
  "W języku włoskim niemal każde rodzime słowo kończy się samogłoską, co nadaje mu charakterystyczną melodyjność.",
  "Język turecki jest aglutynacyjny — zamiast długich zdań często dokleja się kolejne końcówki do jednego rdzenia.",
  "Język węgierski należy do rodziny ugrofińskiej, więc jest bliżej spokrewniony z fińskim i estońskim niż z polskim czy niemieckim.",
  "W języku wietnamskim ten sam ciąg liter może mieć aż 6 różnych znaczeń w zależności od tonu wymowy.",
  "Język islandzki zmienił się tak mało od średniowiecza, że dzisiejsi Islandczycy potrafią czytać XII-wieczne sagi w oryginale.",
  "Najszybciej wymawianymi językami pod względem liczby sylab na sekundę są japoński i hiszpański.",
  "W języku francuskim liczenie od 70 do 99 opiera się na systemie dwudziestkowym — np. 80 to dosłownie „cztery dwudziestki” (quatre-vingts).",
  "Język grecki ma najdłuższą udokumentowaną historię spośród wszystkich żywych języków indoeuropejskich — ponad 3 400 lat zapisu.",
  "W języku holenderskim „gezellig” opisuje przytulną atmosferę i miłe towarzystwo, podobnie jak duńskie „hygge”.",
  "Język czeski ma słynną głoskę „ř”, która występuje niezwykle rzadko w innych językach świata.",
  "Język hindi i język urdu są w mowie niemal w pełni wzajemnie zrozumiałe, ale zapisuje się je dwoma różnymi alfabetami.",
  "W języku tajskim nie stawia się spacji między wyrazami — spacje służą głównie do oddzielania całych zdań.",
  "Język malajski i indonezyjski to bliskie odmiany tego samego języka — znając jeden, bez trudu dogadasz się w drugim.",
  "Badania neurobiologiczne pokazują, że regularna nauka obcych słówek zwiększa plastyczność mózgu niezależnie od wieku.",
  "Około 1 000 najczęściej używanych słów w większości języków pokrywa nawet 75–80% codziennych rozmów w podróży.",
  "W języku chorwackim i serbskim istnieją całe wyrazy i zdania pozbawione samogłosek, np. „prst” (palec) czy „krv” (krew).",
];

function getInitialIndex(): number {
  const now = new Date();
  const dayOfYear = Math.floor(
    (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86_400_000
  );
  return dayOfYear % LANGUAGE_FACTS.length;
}

const DailyFact = () => {
  const [index, setIndex] = useState<number>(getInitialIndex);

  const handleNext = () => {
    setIndex((prev) => {
      let next = Math.floor(Math.random() * LANGUAGE_FACTS.length);
      if (next === prev) {
        next = (prev + 1) % LANGUAGE_FACTS.length;
      }
      return next;
    });
  };

  return (
    <article className="bg-surface-container-low border border-outline-variant/40 rounded-2xl p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-tertiary">
          <span className="w-8 h-8 rounded-full bg-tertiary-container text-on-tertiary-container flex items-center justify-center">
            <Lightbulb className="w-4 h-4" aria-hidden="true" />
          </span>
          <h3 className="text-sm font-medium text-on-surface">
            Ciekawostka dnia
          </h3>
        </div>
        <button
          type="button"
          onClick={handleNext}
          aria-label="Wylosuj inną ciekawostkę"
          title="Losuj inną ciekawostkę"
          className="m3-state-layer inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium text-on-surface-variant hover:text-tertiary hover:bg-surface-container-high transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Inna</span>
        </button>
      </div>
      <p className="text-sm leading-6 text-on-surface-variant pl-3 border-l-2 border-tertiary">
        {LANGUAGE_FACTS[index]}
      </p>
    </article>
  );
};

export default DailyFact;
