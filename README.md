# Giải Rubik

Web app giải khối rubik 3x3: chụp 6 mặt, kiểm tra màu, rồi làm theo từng bước xoay trên khối 3D.
Mọi xử lý nằm trên điện thoại, ảnh không được gửi đi đâu, và dùng được khi không có mạng sau lần mở đầu tiên.

Mở app: https://tannn92.github.io/rubik/

- **iPhone:** mở bằng Safari, bấm Chia sẻ, chọn Thêm vào Màn hình chính.
- **Android:** mở bằng Chrome, mở menu, chọn Cài đặt ứng dụng.

App dành cho khối phối màu chuẩn: trắng đối vàng, xanh lá đối xanh dương, đỏ đối cam.

## Phát triển

```bash
npm install
npm run dev
npm test                          # phần tính toán
npm run build && npm run e2e      # giao diện, cần: npx playwright install chromium webkit
```

Mở app với `?mau=1` để hiện nút lưu mẫu màu ở màn hình kiểm tra. File tải về chỉ chứa số RGB và đáp án đã sửa;
chép vào `tests/vision/fixtures/` để đo độ chính xác nhận diện.

Lời giải do [cubejs](https://github.com/ldez/cubejs) tính (thuật toán hai pha của Kociemba).
