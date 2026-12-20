"use client";

import { useState, useEffect } from "react";
import { loadingSteps } from "@/lib/utils/onboardingData";

/**
 * Asymptotic progress indicator while awaiting the real /api/generate-phrases response.
 * Never fires completion on its own — climbs smoothly up to 94% and cycles status labels.
 */
export const useLoading = () => {
  const [progress, setProgress] = useState(4);
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 94) return 94;
        const remaining = 95 - prev;
        const increment = Math.max(0.6, remaining * 0.06);
        return Math.min(94, prev + increment);
      });
    }, 800);

    const stepInterval = setInterval(() => {
      setCurrentStep((prev) => (prev + 1) % loadingSteps.length);
    }, 4500);

    return () => {
      clearInterval(progressInterval);
      clearInterval(stepInterval);
    };
  }, []);

  return { progress, currentStep };
};
