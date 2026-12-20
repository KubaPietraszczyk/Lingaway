"use client";

import React from "react";
import Link from "next/link";
import { Compass, Home } from "lucide-react";
import { M3Button } from "@/components/ui/M3Button";

export default function NotFound() {
  return (
    <main
      id="main-content"
      className="min-h-dvh bg-surface text-on-surface flex flex-col items-center justify-center p-6 text-center gap-6"
    >
      <div className="w-20 h-20 rounded-3xl bg-secondary-container text-on-secondary-container flex items-center justify-center">
        <Compass className="w-10 h-10" aria-hidden="true" />
      </div>
      <div className="max-w-sm">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-1">
          Błąd 404
        </p>
        <h1 className="text-2xl font-medium text-on-surface">
          Strona nie została znaleziona
        </h1>
        <p className="text-sm text-on-surface-variant mt-2">
          Sprawdź adres URL albo wróć na stronę główną, aby kontynuować naukę.
        </p>
      </div>
      <Link href="/main-page">
        <M3Button variant="filled" size="lg">
          <Home className="w-4 h-4" aria-hidden="true" />
          Powrót do strony głównej
        </M3Button>
      </Link>
    </main>
  );
}
