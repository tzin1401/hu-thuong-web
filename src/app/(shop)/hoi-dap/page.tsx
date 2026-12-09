import type { Metadata } from 'next';
import { SOCIAL } from '@/lib/catalog';

export const metadata: Metadata = { title: 'Hỏi đáp', description: 'Câu hỏi thường gặp về hũ quà, tự ghép, AR, đặt hàng, giao hàng và trồng cây.' };

// Nội dung nguyên văn Phụ lục C.10
const GROUPS: [string, [string, string][]][] = [
  ['Sản phẩm', [
    ['Hũ to cỡ nào?', 'Hũ thủy tinh lục giác 480 ml, cao 11 cm gồm nắp, miệng 7 cm, đáy 9 × 8 cm. Bạn có thể xem hũ đúng kích thước trên bàn mình bằng AR ở trang Tự ghép.'],
    ['Bánh kẹo để được bao lâu?', 'Xem hạn trên nhãn từng món. Macaron dùng trong 3 ngày ở nơi khô thoáng, 5 ngày nếu để ngăn mát.'],
    ['Có in lời nhắn lên thiệp giúp không?', 'Không. Thiệp có giấy trắng bên trong để bạn tự viết tay, vì nét chữ của bạn mới là phần quý nhất.'],
    ['Hũ trống tái sử dụng có an toàn không?', 'Hũ được kiểm tra, rửa sạch và khử trùng, nhưng Hũ Thương khuyên không dùng để đựng đồ ăn. Hũ hợp để đựng đồ kỷ niệm hoặc làm chậu cây.'],
  ]],
  ['Tự ghép và AR', [
    ['Máy nào dùng được AR?', 'Điện thoại Android có hỗ trợ ARCore và iPhone, iPad chạy iOS 12 trở lên. Trên máy tính, quét mã QR để mở trên điện thoại.'],
    ['Vì sao tôi không thấy nút AR?', 'Máy hoặc trình duyệt chưa hỗ trợ AR. Hãy mở bằng Chrome (Android) hoặc Safari (iPhone).'],
    ['Hũ ảo có đúng kích thước thật không?', 'Có. Mô hình dựng theo kích thước đo từ hũ thật và khóa tỉ lệ khi đặt lên bàn.'],
    ['Ô trống trong hũ tự ghép để làm gì?', 'Để bạn tự bỏ đồ riêng khi nhận hũ: thư tay, ảnh, vé kỷ niệm…'],
  ]],
  ['Đặt hàng và thanh toán', [
    ['Có cần tạo tài khoản không?', 'Không. Bạn chỉ cần điền thông tin giao hàng.'],
    ['Chuyển khoản xong bao lâu thì được xác nhận?', 'Thường dưới 2 giờ trong khung 8h–22h. Ngoài giờ đó, Hũ Thương xác nhận vào sáng hôm sau.'],
    ['Chuyển sai nội dung hoặc sai số tiền thì sao?', 'Nhắn Fanpage kèm ảnh giao dịch và mã đơn, Hũ Thương sẽ đối soát tay.'],
    ['Có xuất hóa đơn không?', 'Hũ Thương là dự án học tập, chưa xuất được hóa đơn điện tử.'],
    ['Có hủy đơn được không?', 'Được, nếu hũ chưa giao cho đơn vị vận chuyển. Nhắn Fanpage kèm mã đơn. Đơn đã chuyển khoản được hoàn tiền theo Chính sách thanh toán.'],
  ]],
  ['Giao hàng', [
    ['Giao bằng gì, phí bao nhiêu?', 'Viettel Post. TP.HCM 25.000đ, tỉnh khác 35.000đ.'],
    ['Bao lâu thì nhận được?', 'Hũ Thương xếp hũ 1–2 ngày. Sau đó Viettel Post giao khoảng 1 ngày trong TP.HCM, 2–4 ngày với tỉnh khác (dự kiến; dịp lễ có thể lâu hơn).'],
    ['Vì sao Hũ Macaron chỉ giao TP.HCM?', 'Macaron chỉ ngon trong vài ngày và dễ vỡ, nên chỉ giao quãng ngắn.'],
    ['Giao thẳng cho người nhận được không?', 'Được. Chọn "Giao thẳng cho người nhận" khi đặt hàng.'],
  ]],
  ['Trồng cây và gửi lại hũ', [
    ['Không nảy mầm thì sao?', 'Xem phần "Hỏi nhanh về trồng cây" ở trang Hướng dẫn. Hũ Thương không cam kết mọi hạt đều nảy mầm.'],
    ['Gửi lại hũ thế nào?', 'Đăng ký ở trang Gửi lại hũ. Mỗi hũ đạt yêu cầu nhận voucher 20.000đ.'],
  ]],
];

export default function FaqPage() {
  const contact = SOCIAL.messenger || SOCIAL.facebook;
  return (
    <div className="container" style={{ paddingTop: 40 }}>
      <h1>Hỏi đáp</h1>
      {GROUPS.map(([g, qs]) => (
        <section key={g} style={{ marginTop: 32 }}>
          <h2>{g}</h2>
          {qs.map(([q, a]) => <details key={q} className="acc"><summary>{q}</summary><p>{a}</p></details>)}
        </section>
      ))}
      <p id="lien-he" style={{ marginTop: 32 }}>
        Chưa thấy câu trả lời? {contact ? <a href={contact} target="_blank" rel="noopener noreferrer">Nhắn Hũ Thương qua Fanpage</a> : 'Nhắn Hũ Thương qua Fanpage.'}
      </p>
    </div>
  );
}
