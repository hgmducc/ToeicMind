# CSS của ToeicMindFE

Hướng dẫn đọc và sửa giao diện. Quy chuẩn thiết kế đầy đủ (màu, chữ, khả năng tiếp cận): `ToeicMindAdmin/docs/DESIGN_SYSTEM.md`, mục 14.

## Cấu trúc

`src/index.css` là **mục lục**: nó `@import` các file theo đúng thứ tự dưới đây. Khi hai rule có cùng độ ưu tiên selector, **file nạp sau thắng**, vì vậy đừng đảo thứ tự.

```
src/styles/
├── shared/            DÙNG CHUNG — giống hệt ở ToeicMindFE và ToeicMindAdmin
│   ├── 00-tokens.css             Biến thiết kế: màu, chữ, khoảng cách, bo góc, bóng, chuyển động
│   ├── 00-global.css             Reset, kiểu mặc định của thẻ HTML, focus
│   ├── 01-shell-brand.css        Khung trang đăng nhập, logo
│   ├── 02-illustrations.css      Hình minh họa CSS ở trang đăng nhập (trang trí)
│   ├── 03-forms.css              Ô nhập, nhãn, lỗi, nút gửi
│   ├── 04-google-modal.css       Nút Google, hộp thoại của luồng tài khoản
│   └── 05-account-pages.css      Trang tài khoản, quên mật khẩu, làm quen tài khoản mới
├── components.css     Nút, thẻ, nhãn, hộp thoại, thông báo dùng lại nhiều màn
├── learner.css        Khung trang: thanh trên, menu, đầu trang (page-hero), lưới thẻ
├── vocab.css          Từ vựng: trang chủ, học/chơi, từ của tôi
├── exam.css           Đề thi: danh sách đề, câu hỏi, đáp án, kết quả
├── study.css          Không gian làm bài 2 khung (Luyện tập/Luyện thi) + nội dung bài ngữ pháp
├── dictation.css      Nghe chép
└── plan.css           Lộ trình, kiểm tra đầu vào
```

## Sửa nhanh

| Muốn đổi                                      | Sửa ở                                                                                              |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Màu thương hiệu, màu chữ, nền                 | `shared/00-tokens.css` → `--color-primary`, `--color-ink`, `--color-canvas` …                      |
| Cỡ chữ toàn hệ thống                          | `shared/00-tokens.css` → `--text-xs` (12px) … `--text-4xl` (36px)                                  |
| Khoảng cách, bo góc, bóng                     | `shared/00-tokens.css` → `--space-*` (bội số 4px), `--radius-*`, `--shadow-*`                      |
| Chiều cao nút/ô nhập                          | `shared/00-tokens.css` → `--control-height` (44px), `--control-height-sm` (36px), `--input-height` |
| Ô nhập, form đăng nhập                        | `shared/03-forms.css`                                                                              |
| Nút, thẻ, nhãn, thông báo dùng ở nhiều màn    | `components.css`                                                                                   |
| Khung trang, menu, đầu trang                  | `learner.css`                                                                                      |
| Màn cụ thể (từ vựng, đề, nghe chép, lộ trình) | file trùng tên chức năng                                                                           |
| Màn làm bài, bài ngữ pháp                     | `study.css`                                                                                        |

Sửa file trong `shared/` thì **chép y hệt sang ToeicMindAdmin** (test `tests/styles.test.js` sẽ báo nếu hai bên lệch).

## Quy ước

1. **Chỉ dùng token.** Không viết mã màu (`#…`, `rgb()`) ngoài `shared/00-tokens.css`. Cần màu nhạt hơn: `color-mix(in srgb, var(--color-primary) 20%, transparent)`. Cần màu mới: thêm token (đặt tên theo vai trò, ví dụ `--color-warning-bg`, không theo sắc độ).
2. **Định dạng:** mỗi khai báo một dòng, thụt 2 dấu cách, một dòng trống giữa các rule; selector dài thì xuống dòng sau dấu phẩy. Mỗi file mở đầu bằng chú thích nói file chứa gì.
3. **Tên class:** `khối-phần` viết thường, gạch nối (`study-pane`, `dict-input`); biến thể mới dùng `--` (`seg-tabs--fill`, `study-top-btn--primary`); bộ nút gốc giữ tên cũ `btn btn-primary`, `btn-outline`, `btn-sm`. **Trạng thái** dùng thuộc tính `data-*` hoặc ARIA thay vì thêm class (`[data-active='true']`, `[data-state='correct']`, `[aria-selected='true']`).
4. **Responsive:** viết `@media` ngay dưới rule nó điều chỉnh. Mốc đang dùng: 1100, 900, 760, 640, 480, 420px. Luôn giữ `@media (prefers-reduced-motion: reduce)` khi thêm chuyển động.
5. **Khả năng tiếp cận:** chữ ≥ 12px, tương phản chữ ≥ 4.5:1, viền ô nhập và vòng focus ≥ 3:1, vùng bấm ≥ 44px (nút gọn 36px).
6. **Xoá CSS cũ** khi xoá màn/component. Trước khi xoá một class, tìm nó ở cả `src/`, backend (`ToeicMind/Services`) và `samples/`, vì có class chỉ xuất hiện trong HTML nội dung. Class `grammar-*` trong `study.css` được dùng trong **HTML bài ngữ pháp** do Admin soạn và backend lưu (không xuất hiện trong JSX): đừng xoá khi thấy "không dùng".

## Kiểm tra sau khi sửa

```
npm test          # gồm tests/styles.test.js: token, mục lục index.css, đồng bộ shared/
npm run build
npm run test:ui   # chụp giao diện bằng Chromium với backend giả, kiểm tràn ngang
```
