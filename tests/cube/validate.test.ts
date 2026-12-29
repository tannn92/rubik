import { applyMoves } from '../../src/cube/cube';
import { SOLVED } from '../../src/cube/types';
import { validate } from '../../src/cube/validate';
import { randomStates } from '../helpers';

const swap = (s: string, i: number, j: number) => {
  const a = [...s];
  [a[i], a[j]] = [a[j], a[i]];
  return a.join('');
};

test('khối đã giải', () => {
  expect(validate(SOLVED)).toEqual({ ok: true, solved: true });
});

test('200 khối xáo ngẫu nhiên hợp lệ', () => {
  for (const s of randomStates(200, 7)) expect(validate(s)).toEqual({ ok: true, solved: false });
});

test('thừa thiếu màu', () => {
  expect(validate('R' + SOLVED.slice(1))).toEqual({ ok: false, kind: 'count', over: ['R'], under: ['U'] });
});

test('một cạnh bị lật', () => {
  expect(validate(swap(SOLVED, 7, 19))).toEqual({ ok: false, kind: 'unsolvable' });
});

test('một góc bị xoắn', () => {
  const a = [...SOLVED];
  [a[8], a[9], a[20]] = [a[9], a[20], a[8]];
  expect(validate(a.join(''))).toEqual({ ok: false, kind: 'unsolvable' });
});

test('hai cạnh UF và UR đổi chỗ', () => {
  expect(validate(swap(SOLVED, 19, 10))).toEqual({ ok: false, kind: 'unsolvable' });
});

test('góc soi gương là mảnh không có thật', () => {
  // đổi hai màu của góc URF: đúng ba màu nhưng sai chiều vòng
  expect(validate(swap(SOLVED, 9, 20))).toEqual({ ok: false, kind: 'piece', stickers: [8, 9, 20] });
});

test('mảnh bị trùng đánh dấu mọi bản sao', () => {
  // cạnh UB thành trắng-xanh lá (trùng UF), cạnh DF thành vàng-xanh dương (trùng DB)
  const v = validate(swap(SOLVED, 46, 25));
  expect(v).toEqual({ ok: false, kind: 'piece', stickers: [1, 7, 19, 25, 28, 34, 46, 52] });
});

test('mặt trắng chụp sai chiều báo lỗi mảnh', () => {
  const s = applyMoves(SOLVED, ['R', 'U', 'F']);
  const u = [6, 3, 0, 7, 4, 1, 8, 5, 2].map((i) => s[i]).join('');
  expect(validate(u + s.slice(9))).toMatchObject({ ok: false, kind: 'piece' });
});
