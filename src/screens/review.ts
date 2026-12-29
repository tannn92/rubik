import { COLOR_HEX, COLOR_NAME, FACES, type Face, type Move } from '../cube/types';
import { validate, type Validation } from '../cube/validate';
import { solveInWorker } from '../solver/client';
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

const names = (faces: Face[]) => faces.map((f) => COLOR_NAME[f]).join(', ');

function problem(v: Validation): string | null {
  if (v.ok) return v.solved ? 'Khối này đã đủ 6 mặt rồi.' : null;
  switch (v.kind) {
    case 'count':
      return `Thừa màu ${names(v.over)}, thiếu màu ${names(v.under)}. Mỗi màu phải đủ 9 ô.`;
    case 'piece':
      return 'Các ô được đánh dấu không khớp với khối thật. Kiểm tra lại màu, hoặc chụp lại nếu có mặt bị cầm sai chiều.';
    case 'unsolvable':
      return 'Khối này không giải được. Kiểm tra lại màu; nếu màu đã đúng thì khối từng bị tháo và lắp sai.';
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
          'aria-label': `Chụp lại mặt ${COLOR_NAME[state[i] as Face]}`,
        })
      : el('button', { type: 'button', class: 'sticker', 'data-sticker': String(i), click: () => select(i) }),
  );
  const net = el(
    'div',
    { class: 'net' },
    ...FACES.map((f, g) => el('div', { class: `face face-${f}` }, ...stickers.slice(g * 9, g * 9 + 9))),
  );
  const palette = FACES.map((f) => {
    const b = el('button', { type: 'button', class: 'swatch', 'aria-label': COLOR_NAME[f], click: () => paint(f) });
    b.style.background = COLOR_HEX[f];
    return b;
  });
  const message = el('p', { class: 'message', role: 'alert' });
  let solved = false;
  const solveButton = button('Tìm lời giải', 'btn primary', () => (solved ? o.onRestart() : void solve()));
  const dialog = restartDialog('Màu của cả 6 mặt đang có sẽ bị bỏ.', o.onRestart);
  const main = el(
    'main',
    { class: 'screen review' },
    el(
      'header',
      {},
      el('h1', {}, 'Màu đã đúng chưa?'),
      el('p', { class: 'muted' }, 'Chạm vào ô sai rồi chọn màu đúng. Chạm ô giữa để chụp lại cả mặt.'),
      button('Chụp lại từ đầu', 'link', () => dialog.showModal()),
    ),
    el('div', { class: 'body' }, net, el('div', { class: 'palette', role: 'group', 'aria-label': 'Chọn màu' }, ...palette), message),
    el(
      'footer',
      {},
      ...(o.onExport ? [button('Lưu mẫu', 'btn secondary', () => o.onExport!(state))] : []),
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
        s.setAttribute('aria-label', `Ô ${COLOR_NAME[f]}${uncertain.includes(i) ? ', chưa chắc' : ''}`);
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
    solveButton.textContent = 'Tìm lời giải';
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
    solveButton.textContent = solved ? 'Giải khối khác' : 'Tìm lời giải';
    if (text) return;

    main.inert = true;
    solveButton.textContent = 'Đang tìm lời giải…';
    try {
      const moves = await solveInWorker(state);
      if (!disposed) o.onSolved(moves);
    } catch {
      if (disposed) return;
      main.inert = false;
      message.textContent = 'Chưa tìm được lời giải. Màu bạn nhập vẫn còn.';
      solveButton.textContent = 'Thử lại';
    }
  }

  return () => {
    disposed = true;
  };
}
