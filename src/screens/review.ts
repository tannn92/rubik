import { COLOR_HEX, FACES, type Face, type Move } from '../cube/types';
import { validate, type Validation } from '../cube/validate';
import { solveInWorker } from '../solver/client';
import { t } from '../i18n';
import { button, el, restartDialog } from '../ui';

interface Options {
  state: string;
  uncertain: number[];
  onEdit(state: string, uncertain: number[]): void;
  onRetake(f: Face): void;
  onRestart(): void;
  onSolved(moves: Move[]): void;
  /** Có thì hiện nút lưu mẫu màu, dùng để đo độ chính xác nhận diện. */
  onExport?(state: string): void;
}

const names = (faces: Face[]) => faces.map((f) => t.color[f]).join(', ');

function problem(v: Validation): string | null {
  if (v.ok) return v.solved ? t.alreadySolved : null;
  switch (v.kind) {
    case 'count':
      return t.wrongCount(names(v.over), names(v.under));
    case 'piece':
      return t.wrongPiece;
    case 'unsolvable':
      return t.unsolvable;
  }
}

export function reviewScreen(root: HTMLElement, o: Options): () => void {
  let { state, uncertain } = o;
  let selected: number | null = null;
  let disposed = false;

  const stickers = [...state].map((_, i) =>
    i % 9 === 4
      ? button('↻', 'sticker center', () => o.onRetake(FACES[(i - 4) / 9]), {
          'data-sticker': String(i),
          'aria-label': t.retakeFace(t.color[state[i] as Face]),
        })
      : el('button', { type: 'button', class: 'sticker', 'data-sticker': String(i), click: () => select(i) }),
  );
  const net = el(
    'div',
    { class: 'net' },
    ...FACES.map((f, g) => el('div', { class: `face face-${f}` }, ...stickers.slice(g * 9, g * 9 + 9))),
  );
  const palette = FACES.map((f) => {
    const b = el('button', { type: 'button', class: 'swatch', 'aria-label': t.color[f], click: () => paint(f) });
    b.style.background = COLOR_HEX[f];
    return b;
  });
  const message = el('p', { class: 'message', role: 'alert' });
  let solved = false;
  const solveButton = button(t.findSolution, 'btn primary', () => (solved ? o.onRestart() : void solve()));
  const dialog = restartDialog(t.restartReview, o.onRestart);
  const main = el(
    'main',
    { class: 'screen review' },
    el(
      'header',
      {},
      el('h1', {}, t.reviewTitle),
      el('p', { class: 'muted' }, t.reviewHelp),
      button(t.startOver, 'link', () => dialog.showModal()),
    ),
    el('div', { class: 'body' }, net, el('div', { class: 'palette', role: 'group', 'aria-label': t.pickColor }, ...palette), message),
    el(
      'footer',
      {},
      ...(o.onExport ? [button(t.saveSample, 'btn secondary', () => o.onExport!(state))] : []),
      solveButton,
    ),
    dialog,
  );
  root.replaceChildren(main);
  render();

  function render(): void {
    stickers.forEach((s, i) => {
      const f = state[i] as Face;
      s.dataset.color = f;
      s.style.background = COLOR_HEX[f];
      s.classList.toggle('selected', i === selected);
      s.classList.toggle('uncertain', uncertain.includes(i));
      if (i % 9 !== 4) {
        s.setAttribute('aria-label', uncertain.includes(i) ? t.stickerUnsure(t.color[f]) : t.sticker(t.color[f]));
      }
    });
    palette.forEach((b) => (b.disabled = selected === null));
  }

  function mark(bad: number[]): void {
    stickers.forEach((s, i) => s.classList.toggle('bad', bad.includes(i)));
  }

  function select(i: number): void {
    selected = selected === i ? null : i;
    render();
  }

  function paint(f: Face): void {
    if (selected === null) return;
    const i = selected;
    state = state.slice(0, i) + f + state.slice(i + 1);
    uncertain = uncertain.filter((u) => u !== i);
    selected = null;
    message.textContent = '';
    solved = false;
    solveButton.textContent = t.findSolution;
    mark([]);
    render();
    o.onEdit(state, uncertain);
  }

  async function solve(): Promise<void> {
    const v = validate(state);
    mark(!v.ok && v.kind === 'piece' ? v.stickers : []);
    const text = problem(v);
    message.textContent = text ?? '';
    solved = v.ok && v.solved;
    solveButton.textContent = solved ? t.solveAnother : t.findSolution;
    if (text) return;

    main.inert = true;
    solveButton.textContent = t.finding;
    try {
      const moves = await solveInWorker(state);
      if (!disposed) o.onSolved(moves);
    } catch {
      if (disposed) return;
      main.inert = false;
      message.textContent = t.noSolution;
      solveButton.textContent = t.tryAgain;
    }
  }

  return () => {
    disposed = true;
  };
}
