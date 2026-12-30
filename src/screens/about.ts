import { t } from '../i18n';
import { button, el } from '../ui';

export const SITE = 'https://tannn92.github.io/rubik/';

export function aboutDialog(privacyChoices: (() => Promise<void>) | null): HTMLDialogElement {
  const link = (label: string, page: string) => el('a', { href: SITE + page, target: '_blank', rel: 'noopener' }, label);
  const dialog = el(
    'dialog',
    { class: 'about', 'aria-label': t.appName },
    el('h2', {}, t.appName),
    el('p', {}, t.welcomeFree),
    link(t.privacyPolicy, 'privacy.html'),
    link(t.support, 'support.html'),
    ...(privacyChoices ? [button(t.privacyChoices, 'link', () => void privacyChoices())] : []),
    el('p', { class: 'muted' }, t.trademark),
    el('div', { class: 'actions' }, button(t.close, 'btn primary', () => dialog.close())),
  );
  return dialog;
}
