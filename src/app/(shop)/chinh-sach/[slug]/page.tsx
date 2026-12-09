import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

// Nội dung nguyên văn Phụ lục C.11
const POLICIES: Record<string, { title: string; items: React.ReactNode[] }> = {
  'giao-hang': {
    title: 'Chính sách giao hàng',
    items: [
      <><strong>Đơn vị vận chuyển:</strong> Viettel Post.</>,
      <><strong>Phí:</strong> TP.HCM 25.000đ; tỉnh, thành khác 35.000đ. Phí hiện ở bước đặt hàng trước khi bạn xác nhận.</>,
      <><strong>Thời gian:</strong> Hũ Thương xếp hũ trong 1–2 ngày (mỗi ngày tối đa khoảng 10 hũ). Sau đó Viettel Post giao khoảng 1 ngày trong TP.HCM, 2–4 ngày với tỉnh khác. Đây là thời gian dự kiến; dịp lễ có thể lâu hơn.</>,
      <><strong>Ngày muốn nhận:</strong> bạn có thể chọn khi đặt hàng. Hũ Thương cố gắng giao đúng ngày nhưng không cam kết giờ giao.</>,
      <><strong>Hũ Macaron và hũ tự ghép có macaron:</strong> chỉ giao trong TP.HCM, bắt buộc chọn ngày nhận.</>,
      <><strong>Hũ Giáng Sinh:</strong> nhận đơn đến hết 18/12 với đơn giao tỉnh khác và hết 21/12 với đơn giao TP.HCM.</>,
      <><strong>Đóng gói:</strong> hũ thủy tinh được lót giấy rơm, đặt trong hộp giấy và quấn thêm xốp hơi bên ngoài.</>,
      <><strong>Giao không thành công:</strong> Viettel Post liên hệ lại theo quy định của họ. Đơn bị hoàn về vì không liên lạc được người nhận thì Hũ Thương nhắn cho người đặt để giao lại; phí giao lần hai do khách trả.</>,
    ],
  },
  'doi-tra': {
    title: 'Chính sách đổi trả',
    items: [
      <><strong>Được đổi hoặc hoàn tiền khi:</strong> hũ vỡ, nứt khi nhận; giao sai hoặc thiếu món so với đơn.</>,
      <><strong>Cách báo:</strong> nhắn Fanpage trong <strong>24 giờ</strong> kể từ khi nhận, kèm <strong>video mở hàng</strong> quay liền mạch từ lúc còn nguyên hộp và mã đơn.</>,
      <><strong>Cách xử lý:</strong> Hũ Thương gửi hũ mới (miễn phí giao) hoặc hoàn tiền phần bị lỗi, tùy bạn chọn.</>,
      <><strong>Không áp dụng:</strong> thực phẩm đã mở; không thích hương vị; hạt không nảy mầm (vì phụ thuộc cách trồng và điều kiện thời tiết); hư hỏng do bảo quản sai sau khi nhận.</>,
      <><strong>Hủy đơn:</strong> được hủy khi hũ chưa giao cho Viettel Post.</>,
    ],
  },
  'thanh-toan': {
    title: 'Chính sách thanh toán',
    items: [
      <><strong>Chuyển khoản qua mã QR:</strong> sau khi đặt hàng, trang đơn hiện mã VietQR vào tài khoản TPBank của Hũ Thương, có sẵn số tiền và nội dung là mã đơn. Hũ Thương đối soát và xác nhận trong khoảng 2 giờ (8h–22h). Đơn chưa thanh toán sau 24 giờ sẽ tự hủy.</>,
      <><strong>Thanh toán khi nhận hàng (COD):</strong> trả tiền mặt cho nhân viên Viettel Post.</>,
      <><strong>Hoàn tiền:</strong> với đơn đã chuyển khoản, Hũ Thương chuyển khoản hoàn lại vào tài khoản bạn cung cấp trong <strong>3 ngày làm việc</strong> kể từ khi đồng ý hoàn.</>,
      <><strong>Hũ Thương không bao giờ</strong> gọi điện hay nhắn tin yêu cầu bạn chuyển tiền vào tài khoản khác ngoài tài khoản hiện trên trang đơn hàng.</>,
      <>Website không lưu thông tin thẻ hay tài khoản ngân hàng của bạn.</>,
    ],
  },
  'bao-mat': {
    title: 'Chính sách bảo mật',
    items: [
      <><strong>Thu thập:</strong> họ tên, số điện thoại, email (nếu bạn nhập), địa chỉ giao hàng, tên và số điện thoại người nhận (nếu giao thẳng); thông tin truy cập không định danh (trang đã xem, loại thiết bị) để cải thiện website.</>,
      <><strong>Mục đích:</strong> giao hàng, liên hệ về đơn, xử lý đổi trả và gửi lại hũ, thống kê phục vụ đồ án (đã bỏ tên, số điện thoại, địa chỉ).</>,
      <><strong>Chia sẻ:</strong> chỉ cung cấp tên, số điện thoại, địa chỉ cho Viettel Post để giao hàng. Không bán hay chia sẻ cho bên khác.</>,
      <><strong>Lưu trữ:</strong> trên máy chủ Supabase, có mã hóa đường truyền. Thông tin cá nhân được xóa <strong>1 tháng sau khi đơn hoàn tất</strong>.</>,
      <><strong>Quyền của bạn:</strong> xem, sửa, yêu cầu xóa thông tin bằng cách nhắn Fanpage kèm mã đơn và số điện thoại đặt hàng.</>,
      <><strong>Cookie:</strong> website dùng bộ nhớ trình duyệt để lưu giỏ hàng; Google Analytics (nếu bật) dùng cookie thống kê.</>,
      <><strong>Căn cứ:</strong> Luật Bảo vệ dữ liệu cá nhân và Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân.</>,
    ],
  },
};

// Cả trang phụ thuộc slug và đã dựng sẵn bằng generateStaticParams, nên chặn điều hướng là chấp nhận được
export const instant = false;

export function generateStaticParams() {
  return Object.keys(POLICIES).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = POLICIES[(await params).slug];
  return p ? { title: p.title } : {};
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = POLICIES[(await params).slug];
  if (!p) notFound();
  return (
    <div className="container prose" style={{ paddingTop: 40 }}>
      <h1>{p.title}</h1>
      <ol>{p.items.map((it, i) => <li key={i}>{it}</li>)}</ol>
    </div>
  );
}
