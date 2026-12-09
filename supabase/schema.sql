-- Hũ Thương – cơ sở dữ liệu (Phụ lục F, rút gọn theo docs/KIEN_TRUC.md).
-- Chạy một lần trong Supabase SQL Editor, hoặc: psql "$DATABASE_URL" -f supabase/schema.sql
-- Danh mục sản phẩm nằm ở src/lib/catalog.ts, không lưu trong DB.
-- Chỉ máy chủ truy cập (kết nối trực tiếp bằng DATABASE_URL). Bật RLS, không tạo policy,
-- nên API công khai của Supabase (PostgREST) không đọc được bảng nào.

create table if not exists orders (
  ma_don text primary key,
  token_xem text not null,
  tao_luc timestamptz not null default now(),
  het_han_luc timestamptz,
  ten text not null, sdt text not null, email text,
  giao_cho text not null check (giao_cho in ('toi', 'nguoi_nhan')),
  ten_nguoi_nhan text, sdt_nguoi_nhan text,
  tinh text not null, phuong_xa text not null, so_nha_duong text not null,
  ngay_muon_nhan date, ghi_chu text,
  tam_tinh integer not null, ma_giam_gia text, giam_gia integer not null default 0,
  phi_giao integer not null, tong integer not null,
  phuong_thuc text not null check (phuong_thuc in ('qr', 'cod')),
  trang_thai_tt text not null,      -- CHO_THANH_TOAN | CHO_DOI_SOAT | DA_THANH_TOAN | HET_HAN | HOAN_TIEN | CHUA_THU | DA_THU
  trang_thai_don text not null default 'MOI',  -- MOI | DA_XAC_NHAN | DANG_XEP_HU | DANG_GIAO | DA_GIAO | DA_HUY
  so_hu integer not null,           -- số hũ (không tính thiệp lẻ), dùng cho lịch xếp hũ
  co_macaron boolean not null default false,
  co_tu_ghep boolean not null default false,
  da_xem_ar boolean not null default false,
  ma_giao_dich text unique,         -- mã giao dịch ngân hàng (webhook), chống xác nhận 2 lần
  ma_van_don text,
  nguon text, phien text,
  la_don_thu_nghiem boolean not null default false,
  ly_do_huy text,
  ghi_chu_noi_bo text,
  xong_luc timestamptz,             -- lúc đơn sang DA_GIAO hoặc DA_HUY
  xoa_ca_nhan_luc timestamptz
);
create index if not exists orders_tao_luc on orders (tao_luc desc);
create index if not exists orders_ngay_nhan on orders (ngay_muon_nhan);
create index if not exists orders_tt on orders (trang_thai_tt);

-- Đơn còn giữ hàng: chưa hủy, chưa hết hạn (kể cả đơn QR quá 24 giờ mà cron chưa kịp ghi HET_HAN)
create or replace view don_hieu_luc with (security_invoker = true) as
select * from orders
where trang_thai_don <> 'DA_HUY'
  and trang_thai_tt <> 'HET_HAN'
  and not (trang_thai_tt = 'CHO_THANH_TOAN' and het_han_luc < now());

create table if not exists order_items (
  id bigserial primary key,
  ma_don text not null references orders on delete cascade,
  sku text not null,                -- HT-SPx, HT-TS hoặc HT-TG (tự ghép)
  ten text not null,
  cau_hinh jsonb,                   -- ["cookie","macaron","do-rieng"]
  don_gia integer not null,
  so_luong integer not null check (so_luong between 1 and 20)
);
create index if not exists order_items_ma_don on order_items (ma_don);
-- Thiệp và phụ kiện của hũ tự ghép: {"thiep":"meo-den","loi":"…","trangTri":["no-ruy-bang"]}. Thêm sau, nên dùng alter để chạy lại được
alter table order_items add column if not exists tuy_chon jsonb;

create table if not exists order_history (
  id bigserial primary key,
  ma_don text not null references orders on delete cascade,
  luc timestamptz not null default now(),
  nguoi text not null,              -- khach | he_thong | quan_tri | webhook
  tu text, sang text, ghi_chu text
);
create index if not exists order_history_ma_don on order_history (ma_don);

-- Lượt đã dùng = số đơn còn hiệu lực có mã này, nên đơn hủy/hết hạn tự trả lượt
create table if not exists vouchers (
  ma text primary key,
  kieu text not null check (kieu in ('tien', 'phan_tram')),
  gia_tri integer not null check (gia_tri > 0),
  giam_toi_da integer,
  don_toi_thieu integer not null default 0,
  so_lan_toi_da integer not null default 1,
  nguon text not null,              -- gui-lai-hu | khuyen-mai
  return_id text,
  tao_luc timestamptz not null default now(),
  het_han timestamptz
);

-- Tồn kho Hũ trống tái sử dụng = tổng so_hu_dat của yêu cầu DAT − số đã giữ trong đơn
create table if not exists jar_returns (
  id text primary key,
  tao_luc timestamptz not null default now(),
  ten text not null, sdt text not null,
  so_hu integer not null check (so_hu between 1 and 10),
  cach_gui text not null check (cach_gui in ('buu_cuc', 'mang_toi', 'kem_don_sau')),
  anh bytea, anh_loai text,         -- ảnh hũ (không bắt buộc, ≤ 3 MB), chỉ quản trị xem
  ghi_chu text,
  trang_thai text not null default 'MOI',  -- MOI | DA_NHAN | DAT | KHONG_DAT
  so_hu_dat integer not null default 0,
  xu_ly_luc timestamptz,
  xoa_ca_nhan_luc timestamptz
);

create table if not exists ar_feedback (
  id bigserial primary key,
  tao_luc timestamptz not null default now(),
  phien text,
  diem_huu_ich smallint check (diem_huu_ich between 1 and 5),
  diem_tu_tin smallint check (diem_tu_tin between 1 and 5),
  diem_de_dung smallint check (diem_de_dung between 1 and 5),
  gop_y text, thiet_bi text, cau_hinh jsonb, da_xem_ar boolean
);

create table if not exists events (
  id bigserial primary key,
  luc timestamptz not null default now(),
  phien text not null, ten text not null, du_lieu jsonb, nguon text, duong_dan text, thiet_bi text
);
create index if not exists events_ten_luc on events (ten, luc);

-- Đếm số lần gửi theo cửa sổ thời gian (chống spam đơn, khóa đăng nhập quản trị)
create table if not exists gioi_han (
  khoa text not null,
  luc timestamptz not null default now()
);
create index if not exists gioi_han_khoa_luc on gioi_han (khoa, luc);

alter table orders enable row level security;
alter table order_items enable row level security;
alter table order_history enable row level security;
alter table vouchers enable row level security;
alter table jar_returns enable row level security;
alter table ar_feedback enable row level security;
alter table events enable row level security;
alter table gioi_han enable row level security;
