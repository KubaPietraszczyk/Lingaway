"use client";

import React from "react";
import { Sparkles } from "lucide-react";
import { useLoading } from "@/lib/hooks/useLoading";
import { loadingSteps } from "@/lib/utils/onboardingData";

export const CourseCreation: React.FC = () => {
  const { progress, currentStep } = useLoading();
  const rounded = Math.round(progress);

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-16 text-center gap-6">
      <div className="relative w-20 h-20 flex items-center justify-center">
        <div className="absolute inset-0 rounded-full border-4 border-surface-container-highest border-t-primary animate-spin" />
        <Sparkles className="w-8 h-8 text-primary" aria-hidden="true" />
      </div>

      <div>
        <h1 className="text-2xl font-medium text-on-surface">
          Tworzymy Twój kurs
        </h1>
        <p className="text-sm text-on-surface-variant mt-2 max-w-xs mx-auto">
          AI przygotowuje zwroty i ilustracje do Twojego kursu. Może to potrwać
          około minuty.
        </p>
      </div>

      <div className="w-full max-w-xs">
        <progress
          className="sr-only"
          value={rounded}
          max={100}
          aria-label="Postęp tworzenia kursu"
        />
        <div
          aria-hidden="true"
          className="h-2 rounded-full bg-surface-container-highest overflow-hidden"
        >
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{ width: `${rounded}%` }}
          />
        </div>
        <p className="text-xs font-semibold text-primary mt-2.5 tabular-nums">
          {rounded}% ukończone
        </p>
      </div>

      <p className="text-sm text-on-surface-variant">
        {loadingSteps[currentStep] || "Inicjalizacja..."}
      </p>
    </div>
  );
};
