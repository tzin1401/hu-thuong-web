# KIẾN TRÚC WEBSITE HŨ THƯƠNG

> Dựa trên `Dac_ta_website_Hu_Thuong.md` bản 3.0 (09/12/2026). Viết ngày 09/12/2026.

**Kết luận:** một ứng dụng **Next.js 16 duy nhất (monolith)** chạy trên **Vercel**, dữ liệu ở **Supabase** (Postgres + Storage). Không tách backend riêng, không ORM, không thư viện quản lý state. Quy mô vài chục đơn mỗi ngày nên cách đơn giản nhất là đủ.

---

## 1. Sơ đồ tổng thể

```
Trình duyệt (điện thoại trước, máy tính sau)
 ├─ Trang nội dung (trang chủ, sản phẩm, hướng dẫn, chính sách…)  ← dựng sẵn khi build, phục vụ từ CDN Vercel
 ├─ Phần chạy ở client: giỏ (localStorage) · Tự ghép (<model-viewer>) · gửi sự kiện (sendBeacon)
 └─ fetch /api/*
          │
Vercel (Node.js runtime)
 ├─ proxy.ts ............ chặn /admin khi chưa đăng nhập
 ├─ app/api/* ........... route handler mỏng: đọc dữ liệu → gọi lib/domain → gọi lib/server → trả JSON
 ├─ Cron 03:00 VN ....... /api/cron/daily (đơn hết hạn, xóa thông tin cá nhân quá 30 ngày)
 └─ public/models/ ...... 37 file .glb + poster .webp, dựng sẵn bằng script
          │
Supabase
 ├─ Postgres ............ các bảng ở Phụ lục F + hàm tao_don() + bảng gioi_han
 └─ Storage (riêng tư) .. gui-lai-hu/ (ảnh khách gửi khi đăng ký gửi lại hũ)

Bên ngoài (làm tay): app TPBank để đối soát · Viettel Post · [C] webhook SePay/Casso
```

---

## 2. Các quyết định chính

| # | Vấn đề | Chọn | Lý do |
|---|---|---|---|
| 1 | Kiểu ứng dụng | Monolith Next.js 16, App Router, TypeScript | Đặc tả đã chọn. Một repo, một lần deploy |
| 2 | Danh mục sản phẩm, menu, gợi ý ngân sách | **File `src/lib/catalog.ts`**, không lưu trong DB | Admin không có chức năng sửa sản phẩm, nên đưa vào DB chỉ thêm việc seed và đồng bộ. Trang sản phẩm dựng tĩnh được. `order_items` đã lưu tên và đơn giá lúc mua, nên báo cáo không cần bảng sản phẩm. §2 của đặc tả cho phép |
| 3 | Tính tiền | **Một hàm thuần `tinhGia()`** dùng ở cả hai phía: trình duyệt dùng để hiện trước, máy chủ dùng để quyết định | Hai bên không bao giờ lệch số. Dễ viết test |
| 4 | Không bán quá 30 Hũ Giáng Sinh, không quá 10 hũ một ngày | **Hàm Postgres `tao_don(jsonb)`**, gọi bằng `supabase.rpc()`, bên trong dùng `pg_advisory_xact_lock` | supabase-js không có transaction nhiều lệnh, nên khóa trong một hàm SQL là cách chuẩn. TypeScript kiểm tra và tính tiền trước; SQL chỉ làm phần cần nguyên tử (§4) |
| 5 | Dữ liệu khi chạy trên máy | **Dùng luôn Supabase** (một project dev riêng); bỏ `.data/db.json` | Chỉ một đường code. Hàm `tao_don` không chạy được trên file JSON |
| 6 | Giỏ hàng | `useSyncExternalStore` + localStorage, không dùng thư viện | Giỏ nhỏ, chỉ cần đọc, ghi và đồng bộ giữa các tab |
| 7 | Đơn QR hết hạn sau 24 giờ | **Tính lúc đọc** (đơn `CHO_THANH_TOAN` quá 24 giờ coi như hết hạn), cron 03:00 mới ghi hẳn vào DB | Gói Hobby chỉ cho chạy cron 1 lần/ngày và giờ chạy lệch trong khoảng 1 tiếng. Cron này truy vấn DB mỗi ngày nên Supabase free không bị tạm dừng vì 7 ngày không hoạt động |
| 8 | Đăng nhập admin | Cookie ký HMAC bằng Web Crypto (không cần thư viện). **Kiểm tra ở `proxy.ts` và kiểm tra lại trong từng `/api/admin/*`** | Chỉ chặn ở proxy là chưa đủ, vì route vẫn gọi thẳng được |
| 9 | Chống spam đơn, khóa đăng nhập sau 5 lần sai | Bảng nhỏ `gioi_han(khoa, luc)` trong Postgres, đếm theo cửa sổ thời gian | Không đếm trong RAM được, vì mỗi request serverless có thể chạy trên một máy khác |
| 10 | Mã QR | Máy chủ tự tạo chuỗi VietQR + CRC16 (Phụ lục G.1), vẽ bằng `qrcode` | Không phụ thuộc dịch vụ ngoài. Khoảng 40 dòng, có test với chuỗi mẫu |
| 11 | 3D/AR | 37 file .glb **dựng sẵn** bằng `scripts/build-models.mjs` (three.js chạy trên Node), để trong `public/models`. `<model-viewer>` chỉ nạp ở client | Scene Viewer cần URL file công khai. Dựng sẵn nên máy chủ không tốn CPU. Khách đổi cấu hình thì chỉ cần đổi `src` |
| 12 | **Ảnh cấu hình hũ** cho giỏ, trang đơn, admin | **Dùng poster dựng sẵn** `/models/posters/hu_<o1>_<o2>_<o3>.webp` thay cho chụp `toBlob()` rồi upload | Chỉ có 35 tổ hợp và đã có poster cho từng tổ hợp, ảnh poster cũng đúng các món như ảnh chụp. Nhờ đó không phải gửi base64, upload Storage hay giới hạn 300 KB |
| 13 | Kiểu API | Route handler `/api/*` đúng như Phụ lục E, **không dùng Server Actions** | Webhook, cron và sendBeacon cần URL cố định. Dùng một kiểu cho thống nhất |
| 14 | Chuyển hướng link cũ, header bảo mật | `redirects()` và `headers()` trong `next.config.ts` | Khai báo cấu hình, không cần viết code |
| 15 | Đo lường | `navigator.sendBeacon` gom tối đa 20 sự kiện → `/api/events` → bảng `events` | Đặc tả đã định. GA4 làm sau [S] |

---

## 3. Cấu trúc thư mục

```
hu-thuong-web/
├─ proxy.ts                    chặn /admin/* (trừ /admin/login) khi không có cookie hợp lệ
├─ next.config.ts              redirects 301 (Phụ lục J), security headers + CSP (Phụ lục L.2)
├─ vercel.json                 cron "0 20 * * *" (03:00 VN) → /api/cron/daily
├─ supabase/schema.sql         Phụ lục F (bỏ products, menu_items, budget_suggestions) + gioi_han + hàm tao_don
├─ scripts/build-models.mjs    xuất 37 .glb + poster
├─ public/
│  ├─ models/                  hu_*.glb, posters/*.webp
│  └─ images/                  ảnh sản phẩm .webp
└─ src/
   ├─ app/
   │  ├─ page.tsx                          trang chủ
   │  ├─ san-pham/[slug]/  tu-ghep-hu/  gio-hang/  dat-hang/  don-hang/[ma]/
   │  ├─ tra-cuu-don/  huong-dan/  gui-lai-hu/  ve-chung-toi/  chinh-sach/[slug]/  hoi-dap/
   │  ├─ admin/                            login, tổng quan, đơn, lịch, gửi lại hũ, mã giảm giá, góp ý, xuất CSV
   │  ├─ api/
   │  │  ├─ quote/  orders/  orders/[ma]/  orders/[ma]/da-chuyen-khoan/  orders/tra-cuu/
   │  │  ├─ vouchers/kiem-tra/  returns/  feedback/  events/  stock/
   │  │  ├─ admin/…                        Phụ lục E.2
   │  │  ├─ cron/daily/
   │  │  └─ payments/webhook/              [C]
   │  ├─ sitemap.ts  robots.ts
   ├─ lib/
   │  ├─ catalog.ts            SẢN PHẨM · MENU · GỢI Ý NGÂN SÁCH (nguồn duy nhất, sửa giá ở đây)
   │  ├─ domain/               hàm thuần, không I/O, dùng được ở cả trình duyệt và máy chủ
   │  │  ├─ pricing.ts         tinhGia, chuanHoaCauHinh (sắp theo thứ tự lớp), phiGiao
   │  │  ├─ rules.ts           macaron chỉ HCM, hạn chót Giáng Sinh, khoảng ngày nhận, giới hạn số lượng
   │  │  ├─ status.ts          bảng chuyển trạng thái D.8, trạng thái thực tế (hết hạn lúc đọc)
   │  │  ├─ phone.ts  vietqr.ts  provinces.ts
   │  │  └─ *.test.ts
   │  ├─ server/               chỉ chạy ở máy chủ (đầu file: import 'server-only')
   │  │  ├─ env.ts  db.ts      đọc biến môi trường; Supabase client dùng service role
   │  │  ├─ orders.ts          tạo đơn (gọi rpc tao_don), đọc đơn, đổi trạng thái + ghi lịch sử
   │  │  ├─ admin-auth.ts  rate-limit.ts  csv.ts
   │  └─ client/
   │     ├─ cart.ts            store localStorage
   │     ├─ events.ts          gom và gửi sự kiện bằng sendBeacon
   │     └─ device.ts          nhận biết android / ios / desktop
   └─ components/              ProductCard, CartDrawer, JarViewer (<model-viewer>), StudioPanel, QrPayment…
```

**Quy tắc phụ thuộc:**
- `domain/` không import `server/` hay `client/`.
- Route handler chỉ làm 4 việc: đọc dữ liệu gửi lên → gọi `domain/` → gọi `server/` → trả JSON.

---

## 4. Luồng tạo đơn (chỗ dễ sai nhất)

1. Client gửi `POST /api/orders` với dữ liệu như Phụ lục E.3, kèm `gia_khach_thay`.
2. Route chặn spam: kiểm tra `Origin`, ô ẩn `website` phải rỗng, từ lúc mở trang đến lúc gửi ≥ 3 giây, giới hạn theo IP (bảng `gioi_han`).
3. Kiểm tra từng trường, chuẩn hóa số điện thoại (`domain/phone`).
4. `tinhGia()` tính từ `catalog.ts`. Nếu khác `gia_khach_thay` thì trả `409 GIA_THAY_DOI` kèm báo giá mới.
5. `domain/rules`: macaron chỉ HCM, hạn chót Giáng Sinh, ngày nhận nằm trong khoảng cho phép.
6. TypeScript tạo mã đơn và `token_xem` bằng `crypto.randomBytes`, rồi gọi `supabase.rpc('tao_don', …)`. Hàm này chạy trong **một giao dịch**:
   - lấy khóa bằng `pg_advisory_xact_lock`;
   - đếm số đã giữ của `HT-SP4` và `HT-TS` (bỏ qua đơn đã hủy, đơn hết hạn, và đơn QR chờ quá 24 giờ);
   - đếm số hũ của ngày nhận đã chọn;
   - trừ lượt dùng voucher (`update … where da_dung < so_lan_toi_da`);
   - ghi `orders`, `order_items` và `order_history`.

   Vi phạm điều nào thì `raise exception` kèm mã lỗi (`HET_HANG`, `KIN_LICH`, `VOUCHER_KHONG_HOP_LE`); route đổi mã đó thành mã HTTP theo Phụ lục E.1. Trùng mã đơn thì tạo mã mới và thử lại một lần.
7. Ghi sự kiện `purchase`, trả `{ ma_don, token, url }`.

---

## 5. Chỗ khác đặc tả (cần nhóm đồng ý)

| Đặc tả | Kiến trúc này | Được gì |
|---|---|---|
| Bảng `products`, `menu_items`, `budget_suggestions` + dữ liệu khởi tạo | `catalog.ts` | Bớt 3 bảng, bớt bước seed, trang sản phẩm dựng tĩnh |
| Ảnh cấu hình chụp bằng `toBlob()` rồi upload lên Storage | Dùng poster dựng sẵn của tổ hợp | Bớt upload, bớt base64 trong dữ liệu gửi lên, bớt bucket `cau-hinh` |
| `.data/db.json` khi chạy trên máy | Supabase project dev | Chỉ một đường code, có giao dịch thật |

---

## 6. Rủi ro cần biết

| Rủi ro | Xử lý |
|---|---|
| **Máy này không có mã nguồn `website/hu-thuong-web`** mà đặc tả nói là "đang có" | Nếu nhóm có (GitHub, máy khác) thì đối chiếu cấu trúc ở §3 với mã đó trước khi làm. Nếu không có thì dựng mới theo §3 |
| Next.js 16: `middleware.ts` đổi tên thành `proxy.ts` và chạy trên Node.js; cần Node ≥ 20.9 | Dựng mới thì dùng `proxy.ts` ngay. Nếu có mã cũ thì chạy codemod `middleware-to-proxy` |
| Supabase gói free tạm dừng project sau 7 ngày ít hoạt động | Cron hằng ngày đã truy vấn DB. Vẫn nên mở web kiểm tra 1 ngày trước buổi báo cáo |
| Điều khoản gói Vercel Hobby ghi là dùng cá nhân, phi thương mại, trong khi web nhận tiền thật | Đồ án học tập thì thường không sao, nhưng nhóm nên biết |
| AR trên iPhone: file .usdz do model-viewer tự sinh có thể lỗi | Thử trên iPhone thật ngay khi có file .glb đầu tiên (trưa 10/12). Lỗi thì xuất .usdz riêng và khai báo `ios-src` |
| Thông tin tài khoản ngân hàng nằm trong biến môi trường | Nhóm trưởng tự nhập trên Vercel. Không ghi vào repo hay `.env.example` |

---

## 7. Thứ tự dựng (khớp kế hoạch §0.1 của đặc tả)

1. **Khởi tạo:** tạo app Next.js 16, chạy `schema.sql` trên Supabase, khai biến môi trường, **deploy bản rỗng lên Vercel ngay** để có sẵn HTTPS cho việc thử AR.
2. **`lib/domain` + test:** pricing, rules, vietqr, phone. Đây là phần có tiền và quy tắc nên phải có test; dùng `node --test` (Node ≥ 22.18 chạy thẳng file .ts) hoặc vitest.
3. **API** quote, orders, stock + hàm `tao_don`.
4. **Giỏ → Đặt hàng → Trang đơn QR**, kèm admin tối thiểu: đăng nhập, danh sách đơn, nút "Đã nhận tiền". *Xong bước này là đủ luồng mua để chấm phần 5.*
5. `build-models.mjs` (35 tổ hợp + Hũ Giáng Sinh + chậu cây) + trang Tự ghép + AR.
6. Trang chủ phong cách mới, Hướng dẫn, Gửi lại hũ, Chính sách.
7. Sự kiện, phiếu góp ý AR, xuất CSV, cron hằng ngày.
