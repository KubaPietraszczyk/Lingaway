import { Level } from '../types/onboarding';
import { LANGUAGE_POLISH_MAP } from '../languages';

export async function getSourceLanguages(): Promise<Record<string, string>> {
  try {
    const response = await fetch('/api/languages?type=source');
    if (!response.ok) {
      throw new Error('Failed to fetch languages');
    }
    const data = await response.json();
    if (data?.languages && Object.keys(data.languages).length > 0) {
      return data.languages;
    }
    return LANGUAGE_POLISH_MAP;
  } catch (error) {
    console.error('Error fetching source languages:', error);
    return LANGUAGE_POLISH_MAP;
  }
}

export async function getTargetLanguages(): Promise<Record<string, string>> {
  try {
    const response = await fetch('/api/languages?type=target');
    if (!response.ok) {
      throw new Error('Failed to fetch languages');
    }
    const data = await response.json();
    if (data?.languages && Object.keys(data.languages).length > 0) {
      return data.languages;
    }
    return LANGUAGE_POLISH_MAP;
  } catch (error) {
    console.error('Error fetching target languages:', error);
    return LANGUAGE_POLISH_MAP;
  }
}

// Legacy exports for backward compatibility
export const sourceLanguages: string[] = Object.values(LANGUAGE_POLISH_MAP);
export const targetLanguages: string[] = Object.values(LANGUAGE_POLISH_MAP);

export const categories: string[] = [
  'Biznes', 'Podróże', 'Technologia', 'Zdrowie', 'Edukacja', 'Sport',
  'Kultura i Sztuka', 'Kuchnia i Gastronomia', 'Moda i Uroda', 'Historia',
  'Geografia', 'Nauka (ogólna)', 'Środowisko i Ekologia', 'Polityka i Społeczeństwo',
  'Rodzina i Relacje', 'Hobby i Czas Wolny', 'Motoryzacja', 'Architektura',
  'Psychologia', 'Finanse i Ekonomia', 'Prawo i Administracja', 'Media i Komunikacja',
  'Literatura', 'Muzyka', 'Film i Telewizja', 'Gry i Rozrywka', 'Nauki Społeczne',
  'Fizyka i Astronomia', 'Chemia i Biologia', 'Informatyka i Programowanie'
];

export const studyTimes: string[] = [
  '15 minut',
  '30 minut',
  '45 minut',
  '60 minut',
  '90 minut'
];

export const levels: Level[] = [
  { key: 'beginner', label: 'Początkujący (A1)' },
  { key: 'elementary', label: 'Podstawowy (A2)' },
  { key: 'intermediate', label: 'Średniozaawansowany (B1)' },
  { key: 'upper-intermediate', label: 'Wyższy średniozaawansowany (B2)' },
  { key: 'advanced', label: 'Zaawansowany (C1)' },
  { key: 'proficiency', label: 'Biegły (C2)' }
];

export const loadingSteps: string[] = [
  "Analizujemy Twoje potrzeby...",
  "Wybieramy odpowiednie zwroty...",
  "Przygotowujemy transkrypcję i wymowę...",
  "Tworzymy unikalne obrazy...",
  "Personalizujemy Twoje lekcje...",
  "Optymalizujemy ścieżkę nauki...",
  "Finalizujemy ustawienia kursu...",
  "Już prawie gotowe!",
];
