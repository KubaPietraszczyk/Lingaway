'use client';

import { useState, useCallback } from 'react';
import { UserData } from '@/lib/types/onboarding';

export const useOnboarding = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [userData, setUserData] = useState<UserData>({
    learningLanguage: null,
    learningLanguageCode: null,
    nativeLanguage: null,
    nativeLanguageCode: null,
    studyTime: '30 minut',
    level: null,
    categories: [],
  });

  const updateUserData = useCallback((data: Partial<UserData>) => {
    setUserData(prev => ({ ...prev, ...data }));
  }, []);

  const nextStep = useCallback(() => {
    setCurrentStep(prev => prev + 1);
  }, []);

  const prevStep = useCallback(() => {
    setCurrentStep(prev => Math.max(1, prev - 1));
  }, []);

  const isStepValid = useCallback((step: number): boolean => {
    switch (step) {
      case 1:
        return !!userData.nativeLanguage && !!userData.nativeLanguageCode;
      case 2:
        return !!userData.learningLanguage && !!userData.learningLanguageCode;
      case 3:
        return !!userData.studyTime;
      case 4:
        return !!userData.level;
      case 5:
        return userData.categories.length > 0;
      default:
        return false;
    }
  }, [userData]);

  return {
    currentStep,
    userData,
    updateUserData,
    nextStep,
    prevStep,
    isStepValid,
    setCurrentStep
  };
};
