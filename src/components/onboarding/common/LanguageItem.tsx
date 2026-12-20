"use client";

import React from "react";
import { Check } from "lucide-react";
import { CircleFlag } from "react-circle-flags";
import { LanguageItemProps } from "@/lib/types/onboarding";
import { getCountryCodeForLanguage } from "@/lib/languages";

export const LanguageItem: React.FC<LanguageItemProps> = ({
  language,
  languageCode,
  isSelected,
  onClick,
}) => {
  const countryCode = getCountryCodeForLanguage(languageCode);

  return (
    <button
      type="button"
      onClick={() => onClick(languageCode, language)}
      aria-pressed={isSelected}
      className={`m3-state-layer w-full text-left px-3.5 py-3 rounded-2xl border transition-colors flex items-center gap-3 cursor-pointer ${
        isSelected
          ? "bg-secondary-container text-on-secondary-container border-primary"
          : "bg-surface-container-low text-on-surface border-outline-variant/40 hover:bg-surface-container"
      }`}
    >
      <span
        className="w-7 h-7 rounded-full overflow-hidden shrink-0 flex items-center justify-center"
        aria-hidden="true"
      >
        <CircleFlag countryCode={countryCode} height={28} alt="" />
      </span>
      <span className="font-medium text-sm flex-1 truncate">{language}</span>
      {isSelected && (
        <span className="w-5 h-5 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0">
          <Check className="w-3.5 h-3.5" aria-hidden="true" />
        </span>
      )}
    </button>
  );
};
