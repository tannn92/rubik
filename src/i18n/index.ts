import { IS_NATIVE } from '../platform';
import { en } from './en';
import { vi, type Messages } from './vi';

export type { Messages };
export type Language = 'en' | 'vi';
export const MESSAGES: Record<Language, Messages> = { en, vi };

interface Source {
  native: boolean;
  device: readonly string[];
  query: string;
}

/** Bản web giữ tiếng Việt; bản store theo ngôn ngữ chính của máy. `?lang=` dùng để thử. */
export function chooseLanguage({ native, device, query }: Source): Language {
  const asked = new URLSearchParams(query).get('lang');
  if (asked === 'en' || asked === 'vi') return asked;
  if (!native) return 'vi';
  return /^vi\b/i.test(device[0] ?? '') ? 'vi' : 'en';
}

export const language = chooseLanguage({
  native: IS_NATIVE,
  device: globalThis.navigator?.languages ?? [],
  query: globalThis.location?.search ?? '',
});
export const t = MESSAGES[language];
