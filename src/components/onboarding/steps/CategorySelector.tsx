"use client";

import React, { useState } from "react";
import { Check, Search, Sparkles } from "lucide-react";
import { OnboardingStepProps } from "@/lib/types/onboarding";
import { categories } from "@/lib/utils/onboardingData";
import { M3Button } from "@/components/ui/M3Button";

export const CategorySelector: React.FC<OnboardingStepProps> = ({
  userData,
  onUpdateUserData,
  onNext,
}) => {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredCategories = categories.filter((category) =>
    category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleCategory = (category: string) => {
    const current = userData.categories || [];
    const next = current.includes(category)
      ? current.filter((c) => c !== category)
      : [...current, category];
    onUpdateUserData({ categories: next });
  };

  const count = userData.categories?.length ?? 0;

  return (
    <div className="flex-1 flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-medium text-on-surface">
          Jakie tematy Cię interesują?
        </h1>
        <p className="text-sm text-on-surface-variant mt-1">
          Wybierz co najmniej jedną kategorię — AI dobierze praktyczne zwroty.
        </p>
      </div>

      <div className="relative">
        <label htmlFor="category-search" className="sr-only">
          Filtruj kategorie
        </label>
        <Search
          className="w-4 h-4 text-on-surface-variant absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          id="category-search"
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Szukaj kategorii..."
          className="w-full h-12 pl-11 pr-4 rounded-full bg-surface-container-highest text-on-surface placeholder:text-on-surface-variant text-sm border border-transparent focus:border-primary focus:outline-none"
        />
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar pb-2">
        <div className="flex flex-wrap gap-2.5">
          {filteredCategories.map((category) => {
            const isSelected = userData.categories?.includes(category) ?? false;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggleCategory(category)}
                className={`m3-state-layer inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-secondary-container text-on-secondary-container border-primary"
                    : "bg-surface-container-low text-on-surface border-outline-variant/50 hover:bg-surface-container"
                }`}
              >
                {isSelected && <Check className="w-4 h-4 text-primary" aria-hidden="true" />}
                {category}
              </button>
            );
          })}
        </div>
      </div>

      <div className="sticky bottom-0 pt-6 pb-2 bg-gradient-to-t from-surface via-surface/95 to-transparent">
        <M3Button
          variant="filled"
          size="lg"
          fullWidth
          onClick={onNext}
          disabled={count === 0}
        >
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          {count > 0 ? `Wygeneruj kurs (${count})` : "Wybierz kategorię"}
        </M3Button>
      </div>
    </div>
  );
};
