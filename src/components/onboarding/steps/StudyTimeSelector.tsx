"use client";

import React, { useState } from "react";
import { Check, Clock } from "lucide-react";
import { OnboardingStepProps } from "@/lib/types/onboarding";
import { studyTimes } from "@/lib/utils/onboardingData";
import { M3Button } from "@/components/ui/M3Button";

export const StudyTimeSelector: React.FC<OnboardingStepProps> = ({
  userData,
  onUpdateUserData,
  onNext,
}) => {
  const [selectedTime, setSelectedTime] = useState<string>(
    userData.studyTime || ""
  );

  const handleTimeSelect = (time: string) => {
    setSelectedTime(time);
    onUpdateUserData({ studyTime: time });
  };

  return (
    <div className="flex-1 flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-medium text-on-surface">
          Ile czasu dziennie chcesz poświęcić na naukę?
        </h1>
        <p className="text-sm text-on-surface-variant mt-1">
          Dobierzemy liczbę i priorytet zwrotów do Twojego planu.
        </p>
      </div>

      <div className="flex-1 space-y-2.5 overflow-y-auto no-scrollbar">
        {studyTimes.map((time) => {
          const isSelected = selectedTime === time;
          return (
            <button
              key={time}
              type="button"
              aria-pressed={isSelected}
              onClick={() => handleTimeSelect(time)}
              className={`m3-state-layer w-full p-4 rounded-2xl border text-left flex items-center gap-3.5 transition-colors cursor-pointer ${
                isSelected
                  ? "bg-secondary-container text-on-secondary-container border-primary"
                  : "bg-surface-container-low text-on-surface border-outline-variant/40 hover:bg-surface-container"
              }`}
            >
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isSelected
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container-high text-on-surface-variant"
                }`}
              >
                <Clock className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="font-medium text-sm flex-1">{time}</span>
              {isSelected && (
                <Check className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      <div className="sticky bottom-0 pt-3 pb-2 bg-surface">
        <M3Button
          variant="filled"
          size="lg"
          fullWidth
          onClick={() => selectedTime && onNext()}
          disabled={!selectedTime}
        >
          Kontynuuj
        </M3Button>
      </div>
    </div>
  );
};
