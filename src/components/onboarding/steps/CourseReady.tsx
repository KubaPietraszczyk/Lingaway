"use client";

import React from "react";
import { ArrowRight, BookOpen, CheckCircle2, Clock, Target } from "lucide-react";
import { UserData } from "@/lib/types/onboarding";
import { M3Button } from "@/components/ui/M3Button";

interface CourseReadyProps {
  onStartLearning: () => void;
  userData: UserData;
  isReady?: boolean;
}

function formatCategoryCount(count: number): string {
  if (count === 1) return "1 wybrana kategoria";
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} wybrane kategorie`;
  }
  return `${count} wybranych kategorii`;
}

export const CourseReady: React.FC<CourseReadyProps> = ({
  onStartLearning,
  userData,
  isReady = true,
}) => {
  const categoriesCount = userData.categories?.length || 0;

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-12 text-center gap-6">
      <div className="w-20 h-20 rounded-3xl bg-primary-container text-on-primary-container flex items-center justify-center shadow-sm">
        <CheckCircle2 className="w-10 h-10" aria-hidden="true" />
      </div>

      <div>
        <h1 className="text-2xl sm:text-[28px] font-medium text-on-surface">
          Twój kurs jest gotowy!
        </h1>
        <p className="text-sm text-on-surface-variant mt-2">
          Wszystkie zwroty, ilustracje i ćwiczenia czekają na Ciebie.
        </p>
      </div>

      <div className="w-full max-w-sm rounded-3xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-3 text-left">
        <div className="flex items-center gap-3 text-sm text-on-surface">
          <BookOpen className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <span>
            {userData.nativeLanguage} → {userData.learningLanguage}
          </span>
        </div>
        <div className="flex items-center gap-3 text-sm text-on-surface">
          <Clock className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <span>{userData.studyTime} dziennie</span>
        </div>
        <div className="flex items-center gap-3 text-sm text-on-surface">
          <Target className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <span>{formatCategoryCount(categoriesCount)}</span>
        </div>
      </div>

      <M3Button
        variant="filled"
        size="lg"
        fullWidth
        onClick={onStartLearning}
        disabled={!isReady}
        className="max-w-sm"
      >
        Rozpocznij naukę
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </M3Button>
    </div>
  );
};
