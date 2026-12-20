"use client";

import React, { useState, useMemo } from "react";
import { Search } from "lucide-react";
import { LanguageItem } from "../common/LanguageItem";
import { OnboardingStepProps } from "@/lib/types/onboarding";
import { M3Button } from "@/components/ui/M3Button";

interface LanguageSelectorProps extends OnboardingStepProps {
  languages: Record<string, string>;
  title: string;
  searchId: string;
  searchLabel: string;
  dataKey: "nativeLanguage" | "learningLanguage";
  dataCodeKey: "nativeLanguageCode" | "learningLanguageCode";
  isValidStep: boolean;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  languages,
  title,
  searchId,
  searchLabel,
  dataKey,
  dataCodeKey,
  userData,
  onUpdateUserData,
  onNext,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLanguageCode, setSelectedLanguageCode] = useState<string>(
    userData[dataCodeKey] || ""
  );
  const [selectedLanguage, setSelectedLanguage] = useState<string>(
    userData[dataKey] || ""
  );

  const filteredLanguages = useMemo(() => {
    return Object.entries(languages).filter(([, name]) =>
      name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [languages, searchQuery]);

  const handleLanguageSelect = (languageCode: string, language: string) => {
    setSelectedLanguageCode(languageCode);
    setSelectedLanguage(language);
  };

  const handleContinue = () => {
    if (selectedLanguageCode && selectedLanguage) {
      onUpdateUserData({
        [dataKey]: selectedLanguage,
        [dataCodeKey]: selectedLanguageCode,
      });
      onNext();
    }
  };

  return (
    <div className="flex-1 flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-medium text-on-surface">{title}</h1>
        <p className="text-sm text-on-surface-variant mt-1">
          Wybierz jedną opcję z listy poniżej.
        </p>
      </div>

      <div className="relative">
        <label htmlFor={searchId} className="sr-only">
          {searchLabel}
        </label>
        <Search
          className="w-4 h-4 text-on-surface-variant absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          id={searchId}
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={searchLabel}
          className="w-full h-12 pl-11 pr-4 rounded-full bg-surface-container-highest text-on-surface placeholder:text-on-surface-variant text-sm border border-transparent focus:border-primary focus:outline-none"
        />
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar pb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {filteredLanguages.map(([languageCode, language]) => (
            <LanguageItem
              key={languageCode}
              language={language}
              languageCode={languageCode}
              isSelected={selectedLanguageCode === languageCode}
              onClick={handleLanguageSelect}
            />
          ))}
        </div>
        {filteredLanguages.length === 0 && (
          <p className="text-sm text-on-surface-variant text-center py-6">
            Nie znaleziono języka dla frazy „{searchQuery}”.
          </p>
        )}
      </div>

      <div className="sticky bottom-0 pt-6 pb-2 bg-gradient-to-t from-surface via-surface/95 to-transparent">
        <M3Button
          variant="filled"
          size="lg"
          fullWidth
          onClick={handleContinue}
          disabled={!selectedLanguageCode}
        >
          Kontynuuj
        </M3Button>
      </div>
    </div>
  );
};
