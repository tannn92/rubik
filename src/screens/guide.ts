import { applyMoves } from '../cube/cube';
import type { Move } from '../cube/types';
import { CubeView } from '../guide/cubeView';
import { moveText } from '../guide/text';
import { t } from '../i18n';
import { button, el, restartDialog } from '../ui';

interface Options {
  state: string;
  solution: Move[];
  step: number;
  onStep(step: number): void;
  onFinish(): void;
  onRestart(): void;
}

/** Giữ màn hình sáng khi app đang hiện. Máy không hỗ trợ thì bỏ qua. */
function keepAwake(): () => void {
  let lock: WakeLockSentinel | null = null;
  let released = false;
  const request = async () => {
    if (document.visibilityState !== 'visible') return;
    try {
      const l = await navigator.wakeLock.request('screen');
      if (released) void l.release();
      else lock = l;
    } catch {
      // Máy hết pin hoặc trình duyệt cũ: màn hình tắt theo cài đặt của máy.
    }
  };
  document.addEventListener('visibilitychange', request);
  void request();
  return () => {
    released = true;
    document.removeEventListener('visibilitychange', request);
    void lock?.release();
  };
}

export function guideScreen(root: HTMLElement, o: Options): () => void {
  let step = o.step;
  let holding = step === 0;

  const heading = el('h1');
  const mistake = button(t.mistake, 'link', () => dialog.showModal());
  const canvas = el('canvas', { class: 'cube', 'aria-hidden': 'true' });
  const title = el('p', { class: 'title' });
  const amount = el('p', { class: 'amount' });
  const note = el('p', { class: 'muted' });
  const back = button(t.back, 'btn secondary', goBack);
  const next = button('', 'btn primary', goNext);
  const dialog = restartDialog(t.restartGuide, o.onRestart);
  root.replaceChildren(
    el(
      'main',
      { class: 'screen guide' },
      el('header', {}, heading, mistake),
      canvas,
      el('div', { class: 'instruction', 'aria-live': 'polite' }, title, amount, note),
      el('footer', {}, back, next),
      dialog,
    ),
  );
  const cube = new CubeView(canvas);
  const allowSleep = keepAwake();
  render();

  function render(): void {
    cube.stop();
    cube.setState(applyMoves(o.state, o.solution.slice(0, step)));
    back.hidden = mistake.hidden = holding;
    if (holding) {
      heading.textContent = t.holdTitle;
      title.textContent = t.holdHow;
      amount.textContent = '';
      note.textContent = t.holdNote;
      next.textContent = t.start;
      cube.showHolding();
      return;
    }
    const move = o.solution[step];
    const text = moveText(move);
    heading.textContent = t.step(step + 1, o.solution.length);
    title.textContent = text.title;
    amount.textContent = text.amount;
    note.textContent = '';
    next.textContent = t.next;
    cube.demo(move);
  }

  function goNext(): void {
    if (holding) holding = false;
    else {
      step++;
      o.onStep(step);
      if (step === o.solution.length) return o.onFinish();
    }
    render();
  }

  function goBack(): void {
    if (step === 0) holding = true;
    else o.onStep(--step);
    render();
  }

  return () => {
    allowSleep();
    cube.dispose();
  };
}
