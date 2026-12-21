"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, X } from "lucide-react";
import { useUser } from "@clerk/nextjs";
import { useOnboarding } from "@/lib/hooks/useOnboarding";
import { LanguageSelector } from "./onboarding/steps/LanguageSelector";
import { StudyTimeSelector } from "./onboarding/steps/StudyTimeSelector";
import { LevelSelector } from "./onboarding/steps/LevelSelector";
import { CategorySelector } from "./onboarding/steps/CategorySelector";
import { CourseCreation } from "./onboarding/steps/CourseCreation";
import { CourseReady } from "./onboarding/steps/CourseReady";
import { getSourceLanguages, getTargetLanguages } from "@/lib/utils/onboardingData";
import { useSnackbar } from "./ui/SnackbarProvider";

const TOTAL_STEPS = 5;

const Onboarding: React.FC = () => {
  const router = useRouter();
  const { showSnackbar } = useSnackbar();
  const {
    userData,
    currentStep,
    updateUserData,
    nextStep,
    prevStep,
    isStepValid,
  } = useOnboarding();

  const [showCreation, setShowCreation] = useState(false);
  const [showReady, setShowReady] = useState(false);
  const [createdCourseId, setCreatedCourseId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sourceLanguages, setSourceLanguages] = useState<Record<string, string>>({});
  const [targetLanguages, setTargetLanguages] = useState<Record<string, string>>({});
  const [languagesLoading, setLanguagesLoading] = useState(true);

  const { user } = useUser();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [currentStep, showCreation, showReady]);

  const filteredTargetLanguages = React.useMemo(() => {
    if (!userData.nativeLanguageCode) return targetLanguages;
    return Object.fromEntries(
      Object.entries(targetLanguages).filter(
        ([code]) => code !== userData.nativeLanguageCode
      )
    );
  }, [targetLanguages, userData.nativeLanguageCode]);

  useEffect(() => {
    const loadLanguages = async () => {
      try {
        const [source, target] = await Promise.all([
          getSourceLanguages(),
          getTargetLanguages(),
        ]);
        setSourceLanguages(source);
        setTargetLanguages(target);
      } catch (error) {
        console.error("Error loading languages:", error);
      } finally {
        setLanguagesLoading(false);
      }
    };
    loadLanguages();
  }, []);

  const handleNext = async () => {
    setErrorMessage(null);

    if (currentStep === TOTAL_STEPS) {
      if (!user?.id) {
        const msg = "Nie można pobrać danych użytkownika. Zaloguj się ponownie.";
        setErrorMessage(msg);
        showSnackbar(msg, "error");
        return;
      }

      setShowCreation(true);
      try {
        const userRes = await fetch("/api/user/setup", { method: "GET" });
        if (!userRes.ok) {
          throw new Error("Nie znaleziono użytkownika w bazie danych.");
        }
        const userDataDb = await userRes.json();

        const studyTimeInHours =
          parseFloat(userData.studyTime.split(" ")[0]) / 60;

        const response = await fetch("/api/generate-phrases", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: userDataDb.id,
            source_lang: userData.nativeLanguageCode,
            target_lang: userData.learningLanguageCode,
            proficiency_level: userData.level,
            travel_purpose:
              userData.categories.length > 0
                ? userData.categories.join(", ")
                : "general",
            categories: userData.categories,
            study_time: studyTimeInHours,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || "Nie udało się wygenerować kursu.");
        }

        const result = await response.json();
        if (result.course_id) {
          setCreatedCourseId(String(result.course_id));
        }
        setShowCreation(false);
        setShowReady(true);
        showSnackbar("Twój kurs jest gotowy!", "success");
      } catch (error: unknown) {
        const msg =
          error instanceof Error
            ? error.message
            : "Wystąpił błąd podczas generowania kursu.";
        setShowCreation(false);
        setErrorMessage(msg);
        showSnackbar(msg, "error");
      }
    } else {
      nextStep();
    }
  };

  const handleStartLearning = () => {
    try {
      localStorage.setItem("userOnboardingData", JSON.stringify(userData));
    } catch {
      // Ignore storage errors
    }
    if (createdCourseId) {
      router.push(`/course/${createdCourseId}`);
    } else {
      router.push("/course-page");
    }
  };

  const progressPercent = Math.round((currentStep / TOTAL_STEPS) * 100);

  const commonProps = {
    userData,
    onUpdateUserData: updateUserData,
    onNext: handleNext,
    onBack: prevStep,
    currentStep,
    totalSteps: TOTAL_STEPS,
    isValidStep: isStepValid(currentStep),
  };

  return (
    <div className="min-h-dvh flex flex-col bg-surface text-on-surface">
      {/* Persistent Top Wizard Bar */}
      {!showCreation && !showReady && (
        <header className="sticky top-0 z-20 bg-surface/95 backdrop-blur-md border-b border-outline-variant/40">
          <div className="max-w-lg mx-auto px-4 h-16 flex items-center gap-3">
            <button
              type="button"
              onClick={currentStep > 1 ? prevStep : () => router.push("/main-page")}
              aria-label={currentStep > 1 ? "Poprzedni krok" : "Wróć"}
              className="m3-state-layer -ml-2 p-2.5 rounded-full text-on-surface cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-xs font-medium text-on-surface-variant mb-1.5">
                <span>
                  Krok {currentStep} z {TOTAL_STEPS}
                </span>
                <span className="tabular-nums">{progressPercent}%</span>
              </div>
              <progress
                className="sr-only"
                value={currentStep}
                max={TOTAL_STEPS}
                aria-label={`Krok ${currentStep} z ${TOTAL_STEPS}`}
              />
              <div
                aria-hidden="true"
                className="h-1.5 rounded-full bg-surface-container-highest overflow-hidden"
              >
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <Link
              href="/main-page"
              aria-label="Anuluj tworzenie kursu"
              className="m3-state-layer -mr-2 p-2.5 rounded-full text-on-surface-variant"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </Link>
          </div>
        </header>
      )}

      <main
        id="main-content"
        className={`flex-1 w-full mx-auto px-4 py-6 flex flex-col ${
          !showCreation && !showReady && (currentStep === 1 || currentStep === 2)
            ? "max-w-3xl"
            : "max-w-lg"
        }`}
      >
        {errorMessage && !showCreation && !showReady && (
          <div
            role="alert"
            className="mb-4 rounded-2xl bg-error-container text-on-error-container px-4 py-3 text-sm flex items-start gap-2.5 border border-error/20"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <span className="flex-1">{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              aria-label="Zamknij komunikat błędu"
              className="m3-state-layer p-1 rounded-full shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {showCreation && <CourseCreation />}

        {showReady && (
          <CourseReady
            onStartLearning={handleStartLearning}
            userData={userData}
            isReady={Boolean(createdCourseId)}
          />
        )}

        {!showCreation && !showReady && (
          <>
            {languagesLoading && (currentStep === 1 || currentStep === 2) && (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 py-16 text-on-surface-variant">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-sm">Ładowanie języków...</p>
              </div>
            )}

            {currentStep === 1 && !languagesLoading && (
              <LanguageSelector
                {...commonProps}
                languages={sourceLanguages}
                title="Jaki jest Twój język ojczysty?"
                searchId="native-language-search"
                searchLabel="Wyszukaj język źródłowy"
                dataKey="nativeLanguage"
                dataCodeKey="nativeLanguageCode"
              />
            )}

            {currentStep === 2 && !languagesLoading && (
              <LanguageSelector
                {...commonProps}
                languages={filteredTargetLanguages}
                title="Jakiego języka chcesz się nauczyć?"
                searchId="learning-language-search"
                searchLabel="Wyszukaj język docelowy"
                dataKey="learningLanguage"
                dataCodeKey="learningLanguageCode"
              />
            )}

            {currentStep === 3 && <StudyTimeSelector {...commonProps} />}

            {currentStep === 4 && <LevelSelector {...commonProps} />}

            {currentStep === 5 && <CategorySelector {...commonProps} />}
          </>
        )}
      </main>
    </div>
  );
};

export default Onboarding;
