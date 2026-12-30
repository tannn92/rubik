import type { Face } from '../cube/types';

export const vi = {
  appName: 'Giải Rubik',
  color: { U: 'trắng', R: 'đỏ', F: 'xanh lá', D: 'vàng', L: 'cam', B: 'xanh dương' } as Record<Face, string>,

  cancel: 'Hủy',
  solveAnother: 'Giải khối khác',
  startOver: 'Chụp lại từ đầu',
  restartTitle: 'Chụp lại cả 6 mặt?',
  restartConfirm: 'Chụp lại khối',
  restartCapture: 'Các mặt đã chụp sẽ bị bỏ.',
  restartReview: 'Màu của cả 6 mặt đang có sẽ bị bỏ.',
  restartGuide: 'App sẽ tìm lời giải mới từ khối đang có trên tay bạn. Các bước hiện tại sẽ bị bỏ.',

  cameraDeniedWeb:
    'App chưa được dùng camera. Bấm Thử lại camera rồi chọn Cho phép. Nếu máy không hỏi: trên iPhone, mở Cài đặt, Ứng dụng, Safari, Camera; trên Android, giữ biểu tượng app, mở Thông tin ứng dụng, Quyền. Bạn cũng có thể chọn ảnh có sẵn.',
  cameraDeniedApp:
    'App chưa được dùng camera. Mở Cài đặt của máy, tìm app này, bật Camera rồi quay lại. Bạn cũng có thể chọn ảnh có sẵn.',
  cameraUnavailable: 'Không mở được camera trên máy này. Hãy thử lại hoặc chọn ảnh có sẵn.',
  retryCamera: 'Thử lại camera',
  pickPhoto: 'Chọn ảnh',
  shutter: 'Chụp',
  goBack: 'Quay lại',
  retake: 'Chụp lại',
  usePhoto: 'Dùng ảnh này',
  fitCube: 'Đặt khối rubik vừa khung',
  fitPhoto: 'Kéo và phóng ảnh cho khối vừa khung',
  badPhoto: 'Không đọc được ảnh này. Hãy chọn ảnh khác.',
  retakeFace: (color: string) => `Chụp lại mặt ${color}`,
  faceOf: (n: number, total: number) => `Mặt ${n} trên ${total}`,
  holdFace: (center: string, up: string) => `Tâm ${center}, mặt ${up} ở trên`,

  reviewTitle: 'Màu đã đúng chưa?',
  reviewHelp: 'Chạm vào ô sai rồi chọn màu đúng. Chạm ô giữa để chụp lại cả mặt.',
  pickColor: 'Chọn màu',
  sticker: (color: string) => `Ô ${color}`,
  stickerUnsure: (color: string) => `Ô ${color}, chưa chắc`,
  saveSample: 'Lưu mẫu',
  findSolution: 'Tìm lời giải',
  finding: 'Đang tìm lời giải…',
  tryAgain: 'Thử lại',
  alreadySolved: 'Khối này đã đủ 6 mặt rồi.',
  wrongCount: (over: string, under: string) => `Thừa màu ${over}, thiếu màu ${under}. Mỗi màu phải đủ 9 ô.`,
  wrongPiece:
    'Các ô được đánh dấu không khớp với khối thật. Kiểm tra lại màu, hoặc chụp lại nếu có mặt bị cầm sai chiều.',
  unsolvable: 'Khối này không giải được. Kiểm tra lại màu; nếu màu đã đúng thì khối từng bị tháo và lắp sai.',
  noSolution: 'Chưa tìm được lời giải. Màu bạn nhập vẫn còn.',

  mistake: 'Tôi xoay nhầm',
  holdTitle: 'Cầm khối như hình',
  holdHow: 'Trắng ở trên, xanh lá ở trước',
  holdNote: 'Nhìn màu ô giữa của mỗi mặt. Giữ nguyên cách cầm này cho đến bước cuối.',
  start: 'Bắt đầu',
  back: 'Lùi',
  next: 'Tiếp',
  step: (n: number, total: number) => `Bước ${n} trên ${total}`,
  done: 'Xong! Khối rubik đã đủ 6 mặt.',

  turn: (face: string, how: string) => `Xoay ${face}${how}`,
  half: ' nửa vòng',
  halfTurn: 'Nửa vòng',
  quarterTurn: 'Một phần tư vòng',
  face: {
    U: 'mặt trên',
    R: 'mặt phải',
    F: 'mặt trước',
    D: 'mặt dưới',
    L: 'mặt trái',
    B: 'mặt sau',
  } as Record<Face, string>,
  /** Phần chữ chỉ chiều, theo mắt người đang cầm khối: [thuận, ngược]. */
  direction: {
    U: [' sang trái', ' sang phải'],
    R: [' lên trên', ' xuống dưới'],
    F: [' theo chiều kim đồng hồ', ' ngược chiều kim đồng hồ'],
    D: [' sang phải', ' sang trái'],
    L: [' xuống dưới', ' lên trên'],
    B: [', cạnh trên đi sang trái', ', cạnh trên đi sang phải'],
  } as Record<Face, readonly [string, string]>,
};

export type Messages = typeof vi;
