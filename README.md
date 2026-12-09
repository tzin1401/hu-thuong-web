# Hũ Thương – website bán hũ quà

Next.js 16 + Supabase Postgres, chạy trên Vercel. Kiến trúc: [docs/KIEN_TRUC.md](docs/KIEN_TRUC.md).

## Chạy trên máy

Cần Node ≥ 20.9 và một Postgres (Supabase dev hoặc Postgres trên máy).

```bash
npm install
cp .env.example .env.local     # rồi sửa DATABASE_URL, mật khẩu, khóa
psql "$DATABASE_URL" -f supabase/schema.sql
npm run dev                    # http://localhost:3000
```

| Lệnh | Việc |
|---|---|
| `npm test` | Test phần tính tiền, quy tắc, VietQR, trạng thái đơn |
| `npm run models` | Dựng lại 37 file `public/models/*.glb` |
| `npm run build` | Build bản chạy thật |

## Đưa lên mạng (làm 1 lần)

1. **Supabase:** tạo project → SQL Editor → dán và chạy `supabase/schema.sql`.
   Lấy chuỗi kết nối ở *Connect → Transaction pooler* (cổng **6543**), thay `[YOUR-PASSWORD]`.
2. **GitHub:** tạo repo riêng tư rồi đẩy mã:
   ```bash
   git remote add origin <địa chỉ repo>
   git push -u origin main
   ```
3. **Vercel:** *Add New → Project* → chọn repo → thêm biến môi trường (bảng dưới) → Deploy.
   Cron hằng ngày trong `vercel.json` tự bật.

| Biến | Giá trị |
|---|---|
| `DATABASE_URL` | Chuỗi Transaction pooler ở bước 1 |
| `NEXT_PUBLIC_SITE_URL` | Địa chỉ web, ví dụ `https://hu-thuong.vercel.app` |
| `ADMIN_PASSWORD` | Mật khẩu trang `/admin`, ≥ 12 ký tự |
| `ADMIN_SECRET` | Chuỗi ngẫu nhiên ≥ 32 ký tự (`openssl rand -hex 32`) |
| `CRON_SECRET` | Chuỗi ngẫu nhiên khác (`openssl rand -hex 24`) |
| `BANK_BIN` | `970423` (TPBank) |
| `BANK_ACCOUNT_NO`, `BANK_ACCOUNT_NAME` | **Nhóm trưởng tự nhập.** Tên viết hoa không dấu như trong app ngân hàng. Không ghi vào repo |

4. **Kiểm tra sau khi lên mạng:** đặt 1 đơn QR (ví dụ 1 thiệp 15.000đ), quét mã bằng 2 app ngân hàng khác nhau, xem tên tài khoản, số tiền và nội dung có điền sẵn đúng không. Đánh dấu đơn đó là "Đơn thử nghiệm" trong admin rồi hủy.

## Nội dung nhóm cần bổ sung

| Việc | Ở đâu |
|---|---|
| Link Shopee, TikTok Shop, TikTok, Facebook, Instagram, Messenger | `SOCIAL`, `linkShopee`, `linkTiktokShop` trong `src/lib/catalog.ts` (để trống thì web tự ẩn) |
| Video TikTok ở trang chủ | `TIKTOK_VIDEOS` trong `src/lib/catalog.ts` |
| Ảnh sản phẩm thật | `public/images/sp/*.webp`, đúng tên file ghi trong `catalog.ts` (thiếu ảnh thì web hiện khung "Ảnh cần thay: …") |
| Ảnh các bước hướng dẫn | Tên file hiện trên trang `/huong-dan` |
| Video quay màn hình AR | `public/videos/ar-dat-hu-len-ban.mp4` |
| Thành phần, chất gây dị ứng, hạn dùng | `FOOD_INFO_MISSING` và `thanhPhan` trong `catalog.ts` |
| Số ngày nảy mầm, lượng nước cho viên đất | Trang `src/app/(shop)/huong-dan/page.tsx` |
| Kích thước đo thật (nắp, cổ hũ, cookie, macaron…) | Hằng số trong `src/lib/jar3d/kit.ts` và `pieces.ts`, rồi `npm run models` |
| Sức chứa hũ, thể tích mỗi phần món | `JAR_CAPACITY`, `theTich` trong `src/lib/catalog.ts` |

## Vận hành

- Đối soát chuyển khoản: `/admin` → thẻ **Đơn hàng** → lọc **Chờ đối soát** → mở app TPBank, khớp số tiền và nội dung (mã đơn) → **Đã nhận tiền**.
- Tải CSV sao lưu mỗi tuần: thẻ **Xuất dữ liệu** (không chứa tên, số điện thoại, địa chỉ).
- Thử AR trên ít nhất 1 máy Android và 1 iPhone thật (cần HTTPS, nên thử trên link Vercel).
