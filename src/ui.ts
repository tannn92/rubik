import { t } from './i18n';

type Props = Partial<Record<string, string | boolean | ((e: Event) => void)>>;

/** Tạo phần tử DOM. Thuộc tính có giá trị hàm được gắn làm trình xử lý sự kiện. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (typeof value === 'function') node.addEventListener(name, value);
    else if (value === true) node.setAttribute(name, '');
    else if (typeof value === 'string') node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}

/** Hộp thoại hỏi lại trước khi bỏ 6 mặt đã chụp. */
export function restartDialog(detail: string, onRestart: () => void): HTMLDialogElement {
  const dialog = el(
    'dialog',
    {},
    el('h2', {}, t.restartTitle),
    el('p', {}, detail),
    el(
      'div',
      { class: 'actions' },
      button(t.cancel, 'btn secondary', () => dialog.close()),
      button(t.restartConfirm, 'btn primary', onRestart),
    ),
  );
  return dialog;
}

const TAP_LOCK_MS = 300;
let lastTap = -Infinity;

/**
 * Nút bấm chống chạm đúp. Khóa dùng chung cho mọi nút, vì sau lần chạm đầu
 * một nút khác có thể đã hiện ra ở đúng chỗ đó.
 */
export function button(label: string, className: string, onTap: () => void, props: Props = {}) {
  return el(
    'button',
    {
      type: 'button',
      class: className,
      click: () => {
        const now = performance.now();
        if (now - lastTap < TAP_LOCK_MS) return;
        lastTap = now;
        onTap();
      },
      ...props,
    },
    label,
  );
}
