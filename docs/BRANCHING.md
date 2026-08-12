# Quy ước nhánh

Dự án chạy Git Flow rút gọn. Hai nhánh sống mãi, ba loại nhánh sinh ra rồi xoá.

## Hai nhánh thường trực

| Nhánh | Vai trò | Ai ghi vào |
|---|---|---|
| `main` | Bản đã phát hành. Mọi commit trên đây đều có tag. | Chỉ merge từ `release/*` hoặc `hotfix/*` |
| `develop` | Nơi gom việc đang làm. Đây là nhánh mặc định để rẽ nhánh mới. | Merge từ `feature/*`, `release/*`, `hotfix/*` |

Không commit thẳng vào `main` hay `develop` — cả hai chỉ nhận merge. Riêng
`develop` thì sửa vặt một dòng (sai chính tả, chỉnh comment) commit thẳng cũng
được, khỏi bày vẽ một nhánh cho một ký tự.

## Ba loại nhánh tạm

### `feature/<mô-tả-ngắn>` — thêm việc mới

```
git checkout develop && git pull
git checkout -b feature/tach-nen-anh-jpeg
# ... làm việc, commit ...
git checkout develop
git merge --no-ff feature/tach-nen-anh-jpeg
git branch -d feature/tach-nen-anh-jpeg
```

Rẽ từ `develop`, về `develop`. Tên đặt theo *việc*, không theo tên người hay số
ticket: `feature/auto-detect-and-blue-ui` chứ không phải `feature/hai-2`.

**Luôn `--no-ff`.** Fast-forward thì mấy commit của nhánh tan vào một đường
thẳng, đọc lịch sử sáu tháng sau không còn biết đâu là một phần việc trọn vẹn.
Merge commit giữ lại đúng cái ranh giới đó.

### `release/<phiên-bản>` — chốt bản phát hành

```
git checkout develop
git checkout -b release/0.3.0
# chỉ sửa lặt vặt: CHANGELOG, số phiên bản, sửa lỗi phát hiện lúc kiểm
git checkout main   && git merge --no-ff release/0.3.0
git tag -a v0.3.0 -m "..."
git checkout develop && git merge --no-ff release/0.3.0   # trả ngược sửa đổi
git branch -d release/0.3.0
```

Rẽ từ `develop`, merge vào **cả** `main` **và** `develop`. Bước merge ngược về
`develop` hay bị quên, và quên là mất trắng mọi thứ sửa trên nhánh release.

Từ lúc cắt `release/*`, `develop` mở tiếp cho phần việc của bản sau — đó chính
là lý do nhánh release tồn tại thay vì đóng băng `develop`.

### `hotfix/<mô-tả-ngắn>` — vá gấp bản đang chạy

```
git checkout main
git checkout -b hotfix/vo-mat-na-anh-doc
# ... vá, commit ...
git checkout main    && git merge --no-ff hotfix/vo-mat-na-anh-doc
git tag -a v0.3.1 -m "..."
git checkout develop && git merge --no-ff hotfix/vo-mat-na-anh-doc
git branch -d hotfix/vo-mat-na-anh-doc
```

Rẽ từ `main` (không phải `develop` — bản đang chạy ngoài kia là `main`), merge
vào cả hai như release.

## Đánh số phiên bản

`vMAJOR.MINOR.PATCH`, tag có chú thích (`git tag -a`) chứ không phải tag trần.

- **PATCH** — chỉ sửa lỗi, không đổi cách dùng. Đây là bậc mà `hotfix/*` đẩy lên.
- **MINOR** — thêm tính năng, cũ vẫn chạy nguyên.
- **MAJOR** — đổi thứ đang chạy: định dạng file xuất ra khác đi, tuỳ chọn cũ
  biến mất, kết quả cắt khác hẳn với cùng một ảnh đầu vào.

Bản `v0.x` nghĩa là cách dùng chưa cam kết ổn định.

## Thứ tự merge, tại sao lại thế

```
feature ──▶ develop ──▶ release ──▶ main ──▶ (tag)
                ▲                     │
                └──────── merge ngược ┘
```

Mỗi mũi tên là một `--no-ff`. Đọc `git log --graph --first-parent main` thì ra
đúng danh sách các bản đã phát hành; đọc trên `develop` thì ra danh sách các
phần việc. Hai câu hỏi khác nhau, hai nhánh trả lời, không lẫn vào nhau.

## Kiểm trước khi merge vào develop

Không có CI. Đây là công cụ xử lý ảnh nên **kiểm bằng mắt trên ảnh thật**, đọc
code không thấy được lỗi lệch một pixel:

1. Mở `index.html` trong trình duyệt, nạp `test_resource/input/5.png` (nền
   magenta, có phím đỏ — ảnh khó nhất trong bộ) và `input/4.jpeg` (nền xám
   thường). Cả hai phải ra **33 phím**.
2. Xem trước vài phím màu đậm ở mép ảnh: không được có chấm lạ trong thân phím,
   không viền hồng, không răng cưa.
3. Đổi qua cả ba chế độ nền ở mục "Tuỳ chọn xuất ảnh" rồi tải thử một phím.

Sửa vào đường dò/cắt thì nói rõ trong commit **đã đo được con số gì**, kiểu
"đốm nền 1389 → 0, số phím 33 không đổi". Lịch sử của repo này viết theo lối đó
và nó đáng giá đúng lúc phải lần ngược một hồi quy.
