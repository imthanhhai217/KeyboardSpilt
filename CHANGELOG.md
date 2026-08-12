# Nhật ký thay đổi

Đánh số theo [SemVer](https://semver.org/lang/vi/). Quy ước nhánh xem
[docs/BRANCHING.md](docs/BRANCHING.md).

## [0.2.0] — 2026-08-12

### Thêm
- Ô đánh dấu **"Tự dò khi thêm ảnh"** cạnh nút dò: bật thì mọi đường nạp ảnh
  (chọn file, kéo thả, dán ⌘V) đều chạy dò ngay khi ảnh lên khung. Lựa chọn
  nhớ lại qua các lần mở trang.
- Bảng sinh ảnh bàn phím bằng AI: chọn chủ đề, bảng màu, biến thể bố cục, ảnh
  mẫu và chế độ khung; sinh xong tự nạp vào công cụ rồi dò luôn.
- Bộ script dựng khung và cắt theo hình học trong `test_resource/`.

### Sửa
- **Phím cắt ra bị rỗ chấm xám.** Thước nhận nền `(min(R,B) − G)/min(R,B)`
  bùng lên 1.00 với pixel đỏ tối — mép phím đỏ đo được `rgb(102,0,28)`, mẫu số
  là kênh B chỉ có 28 còn G bằng 0, điểm cao hơn cả nền magenta thật (0.77).
  Những pixel đó bị chấm là nền rồi sơn đè `#7C7C7C`, mà mặt nạ vẫn coi chúng
  là thân phím nên chúng theo phím ra file. Thêm phép kiểm cân bằng
  `min(R,B)/max(R,B)`: magenta thì R và B đều mạnh và xấp xỉ nhau (0.55), đỏ
  thì R áp đảo B (0.17–0.31).

  Đếm pixel nền lọt vào thân phím, trước → sau:

  | ảnh | trước | sau | số phím |
  |---|---|---|---|
  | `input/5.png` (nền magenta, có phím đỏ) | 1389 | 0 | 33, không đổi |
  | `frame-4-chroma.png` | 68 | 0 | 33, không đổi |
  | `input/4.jpeg`, `input/3.png` (nền thường) | 15 / 216 | 15 / 216 | không đổi |

### Đổi
- Giao diện chuyển sang **tông xanh dương + cyan**.
- Bỏ hết emoji, thay bằng bộ icon SVG nét dùng chung — icon giờ đổi màu theo
  trạng thái nút, và không còn phụ thuộc cách mỗi hệ điều hành vẽ emoji.
- Ba màu vẽ thẳng lên canvas lớp phủ gom thành hằng số cạnh `drawOverlay`;
  trước đây rải rác dạng hex trong JS nên sửa bảng màu là chúng lệch lại.

## [0.1.0] — 2026-08-07

- Tách từng phím từ ảnh bàn phím: dò tự động, sửa khung bằng tay, đặt tên,
  xuất PNG lẻ / ZIP / sprite sheet kèm JSON.
- Sửa chất lượng mép phím cắt ra: lẹm viền, răng cưa và nhoè.

[0.2.0]: https://github.com/imthanhhai217/KeyboardSpilt/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/imthanhhai217/KeyboardSpilt/releases/tag/v0.1.0
