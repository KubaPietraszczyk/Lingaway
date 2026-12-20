export interface UserData {
  learningLanguage: string | null;
  learningLanguageCode: string | null;
  nativeLanguage: string | null;
  nativeLanguageCode: string | null;
  studyTime: string;
  level: string | null;
  categories: string[];
}

export interface Level {
  key: string;
  label: string;
}

export interface LanguageItemProps {
  language: string;
  languageCode: string;
  isSelected: boolean;
  onClick: (languageCode: string, language: string) => void;
  flagUrl?: string;
}

export interface OnboardingStepProps {
  userData: UserData;
  onUpdateUserData: (data: Partial<UserData>) => void;
  onNext: () => void;
  onBack: () => void;
  currentStep: number;
  totalSteps: number;
}
