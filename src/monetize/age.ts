import type { AdMobInitializationOptions, MaxAdContentRating } from '@capacitor-community/admob';

export type AgeGroup = 'child' | 'teen' | 'adult';

/** Chỉ biết năm sinh nên tính theo tuổi nhỏ nhất có thể: coi như năm nay chưa tới sinh nhật. */
export function ageGroup(birthYear: number, thisYear: number): AgeGroup {
  const age = thisYear - birthYear - 1;
  return age < 13 ? 'child' : age < 18 ? 'teen' : 'adult';
}

export interface AdPolicy {
  /** Có được hỏi đồng ý và hỏi quyền theo dõi không. */
  ask: boolean;
  /** Chỉ xin quảng cáo không cá nhân hóa. */
  npa: boolean;
  init: AdMobInitializationOptions;
}

const maxAdContentRating = 'General' as MaxAdContentRating;

/** Chưa rõ tuổi thì đối xử như trẻ em. */
export function adPolicy(group: AgeGroup | null): AdPolicy {
  if (group === 'adult') return { ask: true, npa: false, init: { maxAdContentRating } };
  if (group === 'teen') return { ask: false, npa: true, init: { maxAdContentRating, tagForUnderAgeOfConsent: true } };
  return { ask: false, npa: true, init: { maxAdContentRating, tagForChildDirectedTreatment: true } };
}

const KEY = 'app.age';

export function loadAge(): AgeGroup | null {
  try {
    const saved = localStorage.getItem(KEY);
    return saved === 'child' || saved === 'teen' || saved === 'adult' ? saved : null;
  } catch {
    return null;
  }
}

export function saveAge(group: AgeGroup): void {
  try {
    localStorage.setItem(KEY, group);
  } catch {
    // Không lưu được thì lần mở sau hỏi lại.
  }
}
