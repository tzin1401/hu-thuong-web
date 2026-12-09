# KIẾN TRÚC WEBSITE HŨ THƯƠNG

> Dựa trên `Dac_ta_website_Hu_Thuong.md` bản 3.0. Cập nhật 09/12/2026 theo mã nguồn thật.

**Kết luận:** một ứng dụng **Next.js 16 duy nhất** chạy trên **Vercel**, dữ liệu ở **Supabase Postgres**, kết nối thẳng bằng `postgres` (postgres.js). Không tách backend, không ORM, không thư viện quản lý state. Quy mô vài chục đơn mỗi ngày nên cách đơn giản nhất là đủ.

---

## 1. Sơ đồ tổng thể

```
Trình duyệt (điện thoại trước, máy tính sau)
 ├─ Trang nội dung (trang chủ, sản phẩm, hướng dẫn, chính sách…)  ← dựng sẵn khi build
 ├─ Phần chạy ở client: giỏ (localStorage) · Tự ghép (three.js vẽ trực tiếp + vật lý cannon-es; AR qua <model-viewer> ẩn) · gửi sự kiện (sendBeacon)
 └─ fetch /api/*
          │
Vercel (Node.js runtime)
 ├─ src/proxy.ts ........ chặn /admin, /api/admin khi chưa đăng nhập
 ├─ src/app/api/* ....... route handler mỏng: đọc dữ liệu → lib/domain → lib/server → JSON
 ├─ Cron 03:00 VN ....... /api/cron/daily (đơn hết hạn, xóa thông tin cá nhân quá 30 ngày, dọn bảng gioi_han)
 └─ public/models/ ...... 37 file .glb dựng sẵn bằng scripts/build-models.mjs (chỉ để AR Android không có WebXR)
          │
Supabase Postgres (Transaction pooler, cổng 6543)
 └─ supabase/schema.sql: orders, order_items (tuy_chon: lời nhắn trên thiệp + phụ kiện), order_history, vouchers, jar_returns (ảnh bytea),
    ar_feedback, events, gioi_han + view don_hieu_luc. Bật RLS, không có policy → chỉ máy chủ đọc/ghi.

Bên ngoài (làm tay): app TPBank để đối soát · Viettel Post
```

---

## 2. Các quyết định chính

| # | Vấn đề | Chọn | Lý do |
|---|---|---|---|
| 1 | Kiểu ứng dụng | Monolith Next.js 16, App Router, TypeScript, `cacheComponents` | Một repo, một lần deploy |
| 2 | Danh mục sản phẩm, menu, gợi ý ngân sách | **File `src/lib/catalog.ts`**, không lưu trong DB | Admin không sửa sản phẩm. `order_items` đã lưu tên và đơn giá lúc mua |
| 3 | Tính tiền | **Hàm thuần `quote()`** dùng ở cả trình duyệt và máy chủ | Hai bên không lệch số. Có test |
| 4 | Không bán quá 30 Hũ Giáng Sinh, không quá 10 hũ một ngày | **Giao dịch postgres.js** (`sql.begin`) + `pg_advisory_xact_lock` | Viết bằng TypeScript, không cần hàm SQL. Đã thử 35 đơn song song: đúng 30 đơn thành công |
| 5 | Tồn kho, lượt dùng voucher | **Tính từ view `don_hieu_luc`** (bỏ đơn hủy, đơn QR quá 24 giờ) | Đơn hủy hay hết hạn tự trả hàng, không cần cộng trừ |
| 6 | Giỏ hàng | `useSyncExternalStore` + localStorage | Đồng bộ giữa các tab, không cần thư viện |
| 7 | Đơn QR hết hạn sau 24 giờ | **Tính lúc đọc**, cron 03:00 mới ghi hẳn | Vercel Hobby chỉ cho cron 1 lần/ngày. Cron cũng giữ Supabase free không bị tạm dừng |
| 8 | Đăng nhập admin | Cookie ký HMAC (Web Crypto). Kiểm tra ở `proxy.ts` **và** trong từng `/api/admin/*` | Chỉ chặn ở proxy là chưa đủ |
| 9 | Chống spam, khóa đăng nhập | Bảng `gioi_han(khoa, luc)`, IP được băm | Serverless không đếm trong RAM được |
| 10 | Mã QR | Máy chủ tự tạo chuỗi VietQR + CRC16, vẽ bằng `qrcode` | Không phụ thuộc dịch vụ ngoài. Có test |
| 11 | 3D/AR | Hình khối dùng chung ở `src/lib/jar3d/`: trang Tự ghép vẽ trực tiếp (mở nắp, từng món rơi theo vật lý, thiệp bấm phóng to để viết). AR xuất đúng cảnh đang xem ra .glb (có chữ trên thiệp); Android không có WebXR thì dùng .glb dựng sẵn | Scene Viewer cần URL file công khai |
| 12 | Ảnh cấu hình hũ ở giỏ, trang đơn, admin | **Hình SVG `JarArt` vẽ theo 3 ô** | Không cần chụp `toBlob()`, upload hay Storage. Người xếp hũ vẫn thấy đúng thứ tự lớp |
| 13 | Ảnh khách gửi khi đăng ký gửi lại hũ | Lưu `bytea` trong `jar_returns` (≤ 3 MB, jpg/png/webp), admin xem qua `/api/admin/returns/[id]/anh` | Bỏ được Supabase Storage và khóa service role |
| 14 | Kiểu API | Route handler `/api/*` theo Phụ lục E, không dùng Server Actions | Cron và sendBeacon cần URL cố định |
| 15 | Chuyển hướng link cũ, header bảo mật | `redirects()` và `headers()` trong `next.config.ts` | Khai báo, không viết code |
| 16 | Đo lường | `sendBeacon` gom ≤ 20 sự kiện → `/api/events` → bảng `events` | GA4 làm sau |

---

## 3. Cấu trúc thư mục

```
hu-thuong-web/
├─ next.config.ts              redirects 301, CSP + header bảo mật
├─ vercel.json                 cron "0 20 * * *" (03:00 VN) → /api/cron/daily
├─ supabase/schema.sql         chạy 1 lần trên Supabase (chạy lại không hỏng)
├─ scripts/build-models.mjs    npm run models → public/models/*.glb
└─ src/
   ├─ proxy.ts
   ├─ app/
   │  ├─ (shop)/               trang khách: trang chủ, san-pham/[slug], tu-ghep-hu, gio-hang, dat-hang,
   │  │                        don-hang/[ma], tra-cuu-don, huong-dan, gui-lai-hu, ve-chung-toi,
   │  │                        chinh-sach/[slug], hoi-dap (layout có header, footer, giỏ)
   │  ├─ admin/                login + một trang nhiều thẻ
   │  ├─ api/                  quote, orders, orders/[ma], orders/[ma]/da-chuyen-khoan, orders/tra-cuu,
   │  │                        stock, events, feedback, returns, cron/daily, admin/*
   │  └─ sitemap.ts  robots.ts  not-found.tsx  error.tsx
   ├─ lib/
   │  ├─ catalog.ts            SẢN PHẨM · MENU · GỢI Ý NGÂN SÁCH · LINK MẠNG XÃ HỘI (sửa ở đây)
   │  ├─ domain/               hàm thuần, chạy được cả hai phía: pricing, rules, status, phone, vietqr,
   │  │                        provinces, format + domain.test.ts
   │  ├─ server/               chỉ máy chủ: env, db, orders, admin, admin-auth, rate-limit, events, csv, http
   │  └─ client/               store (giỏ), track (sự kiện), api, useStock
   └─ components/              Header, Footer, CartDrawer, ProductGrid, JarArt, Jar3D, Stickers, Studio,
                               CheckoutForm, OrderView, admin/AdminApp…
```

**Quy tắc phụ thuộc:** `domain/` không import `server/` hay `client/`. Route handler chỉ đọc dữ liệu, gọi `domain/` và `server/`, rồi trả JSON.

---

## 4. Luồng tạo đơn

1. Client gửi `POST /api/orders` kèm `gia_khach_thay`, `t_mo` (lúc mở trang), ô ẩn `website`.
2. Route chặn spam: `Origin` cùng tên miền, ô ẩn rỗng, gửi sau ≥ 3 giây, ≤ 5 đơn thành công mỗi 10 phút mỗi IP.
3. `parseCheckout` kiểm tra từng trường, chuẩn hóa số điện thoại.
4. `quote()` tính lại từ `catalog.ts`; khác `gia_khach_thay` thì trả `409 GIA_THAY_DOI` kèm tổng mới.
5. `orderProblems()`: macaron chỉ HCM, hạn chót Giáng Sinh, khoảng ngày nhận, giới hạn số lượng.
6. Một giao dịch: khóa `pg_advisory_xact_lock(4242)` → kiểm tồn kho (`HET_HANG`), ngày kín lịch (`KIN_LICH`), voucher còn lượt → ghi `orders`, `order_items`, `order_history`. Trùng mã đơn thì tạo mã khác.
7. Ghi sự kiện `purchase`, trả `{ ma_don, token, url }`. Trang đơn cần `token` mới xem được.

---

## 5. Chỗ khác đặc tả (cần nhóm đồng ý)

| Đặc tả | Mã nguồn | Được gì |
|---|---|---|
| Bảng `products`, `menu_items`, `budget_suggestions` | `catalog.ts` | Bớt 3 bảng và bước seed |
| supabase-js + Storage + service role key | postgres.js nối thẳng DB; ảnh lưu `bytea` | Có giao dịch thật; chỉ cần 1 biến `DATABASE_URL` |
| Ảnh cấu hình chụp `toBlob()` rồi upload | Hình SVG vẽ theo cấu hình | Bớt upload, bớt bucket |
| Poster .webp cho model-viewer | Chưa có; hiện chữ "Đang mở hũ…" khi tải | three.js chỉ tải khi mở trang Tự ghép hoặc bấm "Xem 3D"; .glb dựng sẵn 1,3–2,4 MB chỉ tải khi mở AR trên Android |
| Ô Phường/Xã là danh sách chọn | Ô nhập tay | Chưa có danh sách 3.321 phường/xã sau sáp nhập |
| Ảnh dán từ ảnh thật IMG_0959–1249 | Màu trơn | Máy dựng chưa có ảnh; có ảnh thì thêm texture vào script |

---

## 6. Rủi ro cần biết

| Rủi ro | Xử lý |
|---|---|
| Supabase free tạm dừng project sau 7 ngày ít hoạt động | Cron hằng ngày đã truy vấn DB. Vẫn nên mở web 1 ngày trước buổi báo cáo |
| Transaction pooler (cổng 6543) không hỗ trợ prepared statement | `db.ts` đã đặt `prepare: false` |
| AR trên iPhone: .usdz do model-viewer tự sinh có thể lỗi | Thử trên iPhone thật. Lỗi thì xuất .usdz riêng và khai báo `ios-src` |
| Điều khoản Vercel Hobby là phi thương mại, trong khi web nhận tiền thật | Đồ án học tập thường không sao, nhưng nhóm nên biết |
| Thông tin tài khoản ngân hàng | Chỉ nằm trong biến môi trường Vercel, nhóm trưởng tự nhập. Thiếu thì trang đơn báo "chưa cấu hình", không hiện QR sai |
| CSP có `'unsafe-inline'` cho script | Cần vì trang dựng sẵn không dùng nonce. Không có dữ liệu khách nào được chèn dạng HTML |
