import { t } from '../i18n';
import { ageGroup, type AgeGroup } from '../monetize/age';
import { button, el } from '../ui';

/** Hỏi năm sinh theo cách trung lập: không chọn sẵn, không nói tuổi nào được gì. */
export function welcomeScreen(root: HTMLElement, onAge: (group: AgeGroup) => void): void {
  const thisYear = new Date().getFullYear();
  const year = el(
    'select',
    { id: 'birth-year', change: () => (go.disabled = !year.value) },
    el('option', { value: '', disabled: true, selected: true }, t.chooseYear),
    ...Array.from({ length: 111 }, (_, i) => el('option', {}, String(thisYear - i))),
  );
  const go = button(t.continue, 'btn primary', () => onAge(ageGroup(Number(year.value), thisYear)), { disabled: true });
  root.replaceChildren(
    el(
      'main',
      { class: 'screen welcome' },
      el('img', { src: './icons/192.png', alt: '', width: '104', height: '104' }),
      el('h1', {}, t.welcome),
      el('p', {}, t.welcomeWhat),
      el('p', { class: 'muted' }, t.welcomeFree),
      el('label', { for: 'birth-year' }, t.birthYear),
      year,
      el('p', { class: 'muted' }, t.birthYearNote),
      el('footer', {}, go),
    ),
  );
}
