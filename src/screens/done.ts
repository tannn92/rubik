import { SOLVED } from '../cube/types';
import { CubeView } from '../guide/cubeView';
import { button, el } from '../ui';

export function doneScreen(root: HTMLElement, onRestart: () => void): () => void {
  const canvas = el('canvas', { class: 'cube', 'aria-hidden': 'true' });
  root.replaceChildren(
    el(
      'main',
      { class: 'screen guide' },
      canvas,
      el('div', { class: 'instruction' }, el('h1', {}, 'Xong! Khối rubik đã đủ 6 mặt.')),
      el('footer', {}, button('Giải khối khác', 'btn primary', onRestart)),
    ),
  );
  const cube = new CubeView(canvas);
  cube.setState(SOLVED);
  cube.showHolding();
  return () => cube.dispose();
}
