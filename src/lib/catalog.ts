// Nguồn dữ liệu sản phẩm DUY NHẤT (đặc tả §2, Phụ lục C.3, H.4). Đổi giá ở đây rồi cập nhật hai sàn theo §6.1.

export type MenuCode = 'cookie' | 'dau-bong-hoa' | 'macaron' | 'marshmallow' | 'do-rieng';

export type MenuItem = {
  ma: MenuCode;
  ten: string;
  tenNgan: string;
  moTaPhan: string;
  giaPhan: number;
  chiHcm: boolean;
  thuTuLop: number; // thứ tự gợi ý (đáy → miệng), dùng để chọn file .glb dựng sẵn
  theTich: number; // phần chiều cao hũ một phần món chiếm khi đổ vào: đo bằng mô phỏng rơi (physics.ts), mặt trên đống món / chiều cao lòng hũ
  mau: string; // màu dùng cho hình minh họa và mô hình 3D
};

export const MENU: MenuItem[] = [
  { ma: 'cookie', ten: 'Bánh cookie', tenNgan: 'Cookie', moTaPhan: 'khoảng 67 g', giaPhan: 20000, chiHcm: false, thuTuLop: 1, theTich: 0.25, mau: '#B9773B' },
  { ma: 'dau-bong-hoa', ten: 'Bánh vị dâu và kẹo bông hoa', tenNgan: 'Dâu & bông hoa', moTaPhan: '1/3 hộp bánh và 1/3 gói kẹo', giaPhan: 19000, chiHcm: false, thuTuLop: 2, theTich: 0.19, mau: '#E58A9A' },
  { ma: 'macaron', ten: 'Macaron', tenNgan: 'Macaron', moTaPhan: '2 cái', giaPhan: 25000, chiHcm: true, thuTuLop: 3, theTich: 0.23, mau: '#9CC9E0' },
  { ma: 'marshmallow', ten: 'Kẹo marshmallow', tenNgan: 'Marshmallow', moTaPhan: '1/2 gói', giaPhan: 15000, chiHcm: false, thuTuLop: 4, theTich: 0.32, mau: '#F3E3EC' },
  { ma: 'do-rieng', ten: 'Để trống cho đồ riêng', tenNgan: 'Đồ riêng', moTaPhan: 'thư tay, ảnh, vé kỷ niệm', giaPhan: 0, chiHcm: false, thuTuLop: 5, theTich: 0.2, mau: 'transparent' },
];

// Thêm món tới khi hũ đầy 90%; 10% trên cùng chừa cho phụ kiện (sao giấy, tim, hoa khô)
export const JAR_CAPACITY = 0.9;

export const MENU_BY_CODE = Object.fromEntries(MENU.map((m) => [m.ma, m])) as Record<MenuCode, MenuItem>;

// Phụ kiện trang trí tặng kèm hũ tự ghép, không tính tiền (mỗi loại tối đa 1)
export type DecorCode = 'sao-giay' | 'tim-giay' | 'hoa-kho' | 'no-ruy-bang' | 'sticker-meo';
export const DECOR: { ma: DecorCode; ten: string; moTa: string; mau: string }[] = [
  { ma: 'sao-giay', ten: 'Sao giấy may mắn', moTa: 'rắc lên trên cùng', mau: '#F2C14E' },
  { ma: 'tim-giay', ten: 'Tim giấy', moTa: 'rắc lên trên cùng', mau: '#D93B48' },
  { ma: 'hoa-kho', ten: 'Hoa khô baby', moTa: 'cài trên cùng', mau: '#EADFF2' },
  { ma: 'no-ruy-bang', ten: 'Nơ ruy băng đỏ', moTa: 'thắt ở cổ hũ', mau: '#B3202A' },
  { ma: 'sticker-meo', ten: 'Sticker mèo đen', moTa: 'dán lên thân hũ', mau: '#1F1A17' },
];
export const DECOR_BY_CODE = Object.fromEntries(DECOR.map((d) => [d.ma, d])) as Record<DecorCode, (typeof DECOR)[number]>;

// Kiểu thiệp hạt giống đặt trước hũ; khách viết lời nhắn, Hũ Thương viết tay lại lên thiệp thật
export type CardStyle = 'hat-giong' | 'kraft' | 'hoa-nhi' | 'meo-den' | 'giang-sinh';
export const CARD_STYLES: { ma: CardStyle; ten: string; nen: string; muc: string; vien: string }[] = [
  { ma: 'hat-giong', ten: 'Giấy hạt giống mộc', nen: '#F4EEDF', muc: '#5A3A2A', vien: '#C9B79A' },
  { ma: 'kraft', ten: 'Kraft nâu', nen: '#C99A6B', muc: '#3B2414', vien: '#8E6438' },
  { ma: 'hoa-nhi', ten: 'Hồng hoa nhí', nen: '#F8DDE3', muc: '#8A2335', vien: '#E58A9A' },
  { ma: 'meo-den', ten: 'Mèo đen Hũ Thương', nen: '#F2EEE6', muc: '#1F1A17', vien: '#7A2424' },
  { ma: 'giang-sinh', ten: 'Giáng sinh', nen: '#FBF3E6', muc: '#8E1A1F', vien: '#2F6B3A' },
];
export const CARD_BY_CODE = Object.fromEntries(CARD_STYLES.map((c) => [c.ma, c])) as Record<CardStyle, (typeof CARD_STYLES)[number]>;
export const CARD_MSG_MAX = 120;

export const BASE_JAR_PRICE = 69000;
export const CUSTOM_SKU = 'HT-TG';
export const CARD_SKU = 'HT-SP1';
export const XMAS_SKU = 'HT-SP4';
export const REUSED_SKU = 'HT-TS';
export const HCM = 'TP. Hồ Chí Minh';
export const SHIPPING_FEE = { hcm: 25000, tinh: 35000 };
export const DAILY_JAR_CAP = 10;
export const QR_HOLD_HOURS = 24;
export const JAR_SIZE_TEXT = 'Hũ thủy tinh lục giác 480 ml, cao 11 cm gồm nắp, miệng 7 cm, đáy 9 × 8 cm.';
export const FOOD_INFO_MISSING = 'Nơi bán chưa cung cấp thông tin thành phần.';

export type ProductKind = 'co-ruot' | 'hu-trong' | 'giang-sinh' | 'thiep';

export type Product = {
  sku: string;
  slug: string;
  ten: string;
  cauNgan: string;
  moTa: string;
  thanhPhan: { mon: string; soLuong: string }[];
  gia: number;
  loai: ProductKind;
  coHu: boolean;
  chiHcm: boolean;
  chiWeb: boolean;
  gioiHan: number | null; // null = không giới hạn; HT-TS lấy tồn kho từ hũ thu hồi
  hanChot?: { tinh: string; hcm: string; nhanToiDa: string };
  model: string | null; // file trong /models
  cauHinhGanNhat: MenuCode[] | null; // dùng cho "Tự ghép từ mẫu này"
  anh: string[]; // đường dẫn trong /public; chưa có file thì hiện khung ghi tên ảnh
  nhan: string[];
  linkShopee: string;
  linkTiktokShop: string;
};

const goiChung = [
  { mon: 'Thiệp hạt giống', soLuong: '1' },
  { mon: 'Viên đất nén xơ dừa', soLuong: '5' },
];

export const PRODUCTS: Product[] = [
  {
    sku: 'HT-SP1', slug: 'thiep-hat-giong', ten: 'Thiệp hạt giống', gia: 15000, loai: 'thiep', coHu: false,
    cauNgan: 'Viết lời thương, gieo thành cây.',
    moTa: 'Thiệp cỡ A5 làm thủ công từ giấy tái chế, trộn hạt chia, hướng dương và sao nhái. Bên trong có giấy trắng để bạn viết lời nhắn. Đọc xong, người nhận xé nhỏ thiệp, gieo vào đất và tưới nước để hạt nảy mầm.',
    thanhPhan: [{ mon: 'Thiệp giấy hạt giống cỡ A5 (hạt chia, hướng dương, sao nhái)', soLuong: '1' }],
    chiHcm: false, chiWeb: false, gioiHan: null, model: null, cauHinhGanNhat: null,
    anh: ['/images/sp/thiep-hat-giong-1.webp'], nhan: [],
    linkShopee: '', linkTiktokShop: '',
  },
  {
    sku: 'HT-SP2', slug: 'hu-trong-tu-goi-yeu-thuong', ten: 'Hũ Trống – Tự Gói Yêu Thương', gia: 69000, loai: 'hu-trong', coHu: true,
    cauNgan: 'Hũ trống để bạn tự gói điều riêng.',
    moTa: 'Dành cho người muốn tự tay chuẩn bị món quà. Bộ gồm hũ thủy tinh lục giác nắp đen, thiệp hạt giống, 5 viên đất nén xơ dừa, tem logo, hộp giấy và giấy rơm lót. Bạn bỏ vào hũ thư tay, ảnh in, vé kỷ niệm hay món nhỏ tự làm, rồi đóng nắp và trao tay.',
    thanhPhan: [{ mon: 'Hũ thủy tinh lục giác nắp đen', soLuong: '1' }, ...goiChung, { mon: 'Tem logo', soLuong: '1' }, { mon: 'Hộp giấy, giấy rơm', soLuong: '1 bộ' }],
    chiHcm: false, chiWeb: false, gioiHan: null, model: 'hu_do-rieng_do-rieng_do-rieng.glb', cauHinhGanNhat: ['do-rieng', 'do-rieng', 'do-rieng'],
    anh: ['/images/sp/hu-trong-1.webp', '/images/sp/hu-trong-2.webp'], nhan: [],
    linkShopee: '', linkTiktokShop: '',
  },
  {
    sku: 'HT-SP3', slug: 'hu-banh-quy', ten: 'Hũ Bánh Quy', gia: 125000, loai: 'co-ruot', coHu: true,
    cauNgan: 'Hũ đầy 200 g bánh quy.',
    moTa: 'Hũ thủy tinh đầy khoảng 200 g bánh cookie, thắt dây thừng và tag giấy. Kèm thiệp hạt giống để viết lời nhắn và 5 viên đất nén để biến hũ thành chậu cây sau khi dùng hết bánh.',
    thanhPhan: [{ mon: 'Bánh cookie', soLuong: '200 g' }, ...goiChung, { mon: 'Tem', soLuong: '2' }, { mon: 'Dây thừng, tag', soLuong: '1 bộ' }, { mon: 'Hộp giấy, giấy rơm', soLuong: '1 bộ' }],
    chiHcm: false, chiWeb: false, gioiHan: null, model: 'hu_cookie_cookie_cookie.glb', cauHinhGanNhat: ['cookie', 'cookie', 'cookie'],
    anh: ['/images/sp/hu-banh-quy-1.webp', '/images/sp/hu-banh-quy-2.webp'], nhan: [],
    linkShopee: '', linkTiktokShop: '',
  },
  {
    sku: 'HT-SP5', slug: 'hu-macaron', ten: 'Hũ Macaron', gia: 129000, loai: 'co-ruot', coHu: true,
    cauNgan: '4 macaron, bánh dâu và kẹo bông hoa. Chỉ giao TP.HCM.',
    moTa: '4 chiếc macaron nhiều màu, bánh vị dâu và kẹo bông hoa trong hũ thủy tinh lục giác. Macaron dùng ngon nhất trong 3 ngày ở nơi khô thoáng, 5 ngày nếu để ngăn mát, nên Hũ Thương chỉ giao Hũ Macaron trong TP.HCM và giao đúng ngày bạn chọn.',
    thanhPhan: [{ mon: 'Macaron', soLuong: '4 cái' }, { mon: 'Bánh vị dâu', soLuong: '1/3 hộp' }, { mon: 'Kẹo bông hoa', soLuong: '1/3 gói' }, ...goiChung, { mon: 'Tem, dây thừng, tag', soLuong: '1 bộ' }, { mon: 'Hộp giấy, giấy rơm', soLuong: '1 bộ' }],
    chiHcm: true, chiWeb: true, gioiHan: null, model: 'hu_dau-bong-hoa_macaron_macaron.glb', cauHinhGanNhat: ['dau-bong-hoa', 'macaron', 'macaron'],
    anh: ['/images/sp/hu-macaron-1.webp', '/images/sp/hu-macaron-2.webp'], nhan: ['Chỉ giao TP.HCM'],
    linkShopee: '', linkTiktokShop: '',
  },
  {
    sku: 'HT-SP4', slug: 'hu-giang-sinh', ten: 'Hũ Giáng Sinh', gia: 159000, loai: 'giang-sinh', coHu: true,
    cauNgan: 'Phiên bản Giáng sinh, chỉ 30 hũ.',
    moTa: 'Marshmallow, marshmallow hình ông già Noel và cây thông, kẹo gậy sọc đỏ trắng trong hũ trang trí Giáng sinh. Chỉ làm 30 hũ. Nhận đơn đến 18/12 với đơn giao tỉnh khác và đến 21/12 với đơn giao TP.HCM, để quà kịp đến trước đêm Giáng sinh.',
    thanhPhan: [{ mon: 'Kẹo marshmallow', soLuong: '1 gói' }, { mon: 'Marshmallow Noel', soLuong: '2 cái' }, { mon: 'Kẹo gậy', soLuong: '2 cái' }, ...goiChung, { mon: 'Tem, dây thừng, tag', soLuong: '1 bộ' }, { mon: 'Hộp giấy, giấy rơm', soLuong: '1 bộ' }],
    chiHcm: false, chiWeb: false, gioiHan: 30,
    hanChot: { tinh: '2026-12-18T23:59:59+07:00', hcm: '2026-12-21T23:59:59+07:00', nhanToiDa: '2026-12-24' },
    model: 'hu_giang-sinh.glb', cauHinhGanNhat: ['dau-bong-hoa', 'marshmallow', 'marshmallow'],
    anh: ['/images/sp/hu-giang-sinh-1.webp', '/images/sp/hu-giang-sinh-2.webp'], nhan: [],
    linkShopee: '', linkTiktokShop: '',
  },
  {
    sku: 'HT-TS', slug: 'hu-trong-tai-su-dung', ten: 'Hũ trống tái sử dụng', gia: 59000, loai: 'hu-trong', coHu: true,
    cauNgan: 'Hũ đã qua sử dụng, làm sạch và kiểm tra.',
    moTa: 'Hũ do khách gửi lại, đã được kiểm tra không nứt mẻ, rửa sạch, khử trùng và dán nhãn "hũ tái sử dụng". Bộ gồm hũ, thiệp hạt giống, 5 viên đất nén, tem, hộp giấy và giấy rơm. Không dùng để đựng đồ ăn. Số lượng tùy số hũ nhận lại được.',
    thanhPhan: [{ mon: 'Hũ thủy tinh đã thu hồi, làm sạch và kiểm tra', soLuong: '1' }, ...goiChung, { mon: 'Tem', soLuong: '1' }, { mon: 'Hộp giấy, giấy rơm', soLuong: '1 bộ' }],
    chiHcm: false, chiWeb: true, gioiHan: null, model: 'hu_do-rieng_do-rieng_do-rieng.glb', cauHinhGanNhat: ['do-rieng', 'do-rieng', 'do-rieng'],
    anh: ['/images/sp/hu-tai-su-dung-1.webp'], nhan: ['Tái sử dụng'],
    linkShopee: '', linkTiktokShop: '',
  },
];

export const PRODUCT_BY_SKU = Object.fromEntries(PRODUCTS.map((p) => [p.sku, p])) as Record<string, Product>;
export const PRODUCT_BY_SLUG = Object.fromEntries(PRODUCTS.map((p) => [p.slug, p])) as Record<string, Product>;

// Bộ có sẵn trùng thành phần với một cấu hình tự ghép (§4.3.4)
export const PRESET_MATCH: { cauHinh: string; sku: string }[] = [
  { cauHinh: 'cookie,cookie,cookie', sku: 'HT-SP3' },
  { cauHinh: 'dau-bong-hoa,macaron,macaron', sku: 'HT-SP5' },
];

export const BUDGETS = [100000, 120000, 150000] as const;

// Phụ lục H.4: gợi ý cố định, không dùng AI
export const BUDGET_SUGGESTIONS: { mucNganSach: number; o: MenuCode[]; ghiChu?: string }[] = [
  { mucNganSach: 100000, o: ['cookie', 'do-rieng', 'do-rieng'] },
  { mucNganSach: 100000, o: ['macaron', 'do-rieng', 'do-rieng'] },
  { mucNganSach: 100000, o: ['marshmallow', 'marshmallow', 'do-rieng'] },
  { mucNganSach: 120000, o: ['cookie', 'macaron', 'do-rieng'] },
  { mucNganSach: 120000, o: ['cookie', 'cookie', 'do-rieng'] },
  { mucNganSach: 120000, o: ['macaron', 'macaron', 'do-rieng'] },
  { mucNganSach: 150000, o: ['macaron', 'macaron', 'macaron'] },
  { mucNganSach: 150000, o: ['cookie', 'macaron', 'macaron'] },
  { mucNganSach: 150000, o: ['dau-bong-hoa', 'macaron', 'macaron'], ghiChu: 'Hũ Macaron có sẵn 129.000đ' },
];

// Link mạng xã hội: để trống thì ẩn (Phụ lục O, câu 7–8)
export const SOCIAL = {
  shopee: '',
  tiktokShop: '',
  tiktok: '',
  facebook: '',
  instagram: '',
  messenger: '',
};

export const TIKTOK_VIDEOS: { url: string; sku: string }[] = [];
