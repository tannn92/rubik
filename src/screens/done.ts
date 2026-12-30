import { SOLVED } from '../cube/types';
import { CubeView } from '../guide/cubeView';
import { t } from '../i18n';
import { button, el } from '../ui';

export function doneScreen(root: HTMLElement, onRestart: () => void): () => void {
  const canvas = el('canvas', { class: 'cube', 'aria-hidden': 'true' });
  root.replaceChildren(
    el(
      'main',
      { class: 'screen guide' },
      canvas,
      el('div', { class: 'instruction' }, el('h1', {}, t.done)),
      el('footer', {}, button(t.solveAnother, 'btn primary', onRestart)),
    ),
  );
  const cube = new CubeView(canvas);
  cube.setState(SOLVED);
  cube.showHolding();
  return () => cube.dispose();
}
