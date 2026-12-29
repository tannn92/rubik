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
