import type { Metadata } from 'next';
import Link from 'next/link';
import JarArt, { type JarVariant } from '@/components/JarArt';
import { GuideTracker } from '@/components/ContentClient';

export const metadata: Metadata = {
  title: 'Hướng dẫn gieo thiệp hạt giống trong hũ',
  description: 'Từ mở hũ đến chậu cây nhỏ: cách ngâm đất nén, gieo thiệp và chăm mầm.',
};

// Nội dung nguyên văn Phụ lục C.7. Chỗ [ ] chờ nhóm điền theo bao bì.
const STEPS: { id: string; t: string; body: React.ReactNode; art: JarVariant; photo: string }[] = [
  { id: 'mo-hu', t: 'Mở hũ', art: ['cookie', 'macaron', 'do-rieng'], photo: 'huong-dan-1-mo-hu.webp',
    body: <p>Xoay nắp ngược chiều kim đồng hồ. Lấy tấm thiệp hạt giống và túi 5 viên đất nén ra để riêng. Nếu chưa gieo ngay, cất thiệp ở nơi khô ráo, tránh ẩm.</p> },
  { id: 'thuong-thuc', t: 'Thưởng thức phần quà', art: ['cookie', 'cookie', 'cookie'], photo: 'huong-dan-2-thuong-thuc.webp',
    body: <>
      <p>Dùng bánh kẹo theo hạn ghi trên nhãn. Macaron dùng ngon nhất trong 3 ngày ở nơi khô thoáng, 5 ngày nếu để ngăn mát. Nếu bạn dị ứng thực phẩm, xem thành phần ở trang sản phẩm trước khi dùng.</p>
      <p className="small muted"><em>Nếu bạn là người tặng và mua Hũ Trống:</em> bỏ vào hũ thư tay, ảnh in, vé kỷ niệm hoặc món nhỏ tự làm. Lót giấy rơm dưới đáy để đồ không xô lệch.</p>
    </> },
  { id: 'rua-hu', t: 'Rửa hũ', art: ['do-rieng', 'do-rieng', 'do-rieng'], photo: 'huong-dan-3-rua-hu.webp',
    body: <p>Rửa bằng nước nóng hoặc nước rửa chén rồi lau khô. Không đổ nước sôi vào hũ đang lạnh để tránh nứt.</p> },
  { id: 'chuan-bi-dat', t: 'Chuẩn bị đất', art: 'plant', photo: 'huong-dan-4-dat.webp',
    body: <p>Cho 1–2 viên đất nén vào hũ, rót nước ấm theo hướng dẫn trên bao bì viên đất, chờ đất nở hết. Dùng thìa xới tơi, đất nên ẩm chứ không sũng nước.</p> },
  { id: 'gieo-thiep', t: 'Gieo thiệp', art: 'card', photo: 'huong-dan-5-gieo-thiep.webp',
    body: <p>Xé thiệp thành những mảnh nhỏ cỡ đầu ngón tay. Đặt các mảnh lên mặt đất, phủ một lớp đất mỏng khoảng 0,5 cm.</p> },
  { id: 'tuoi', t: 'Tưới và đặt chậu', art: 'plant', photo: 'huong-dan-6-tuoi.webp',
    body: <p>Phun sương cho ẩm mặt đất. Đặt hũ nơi có ánh sáng gián tiếp, như bệ cửa sổ. <strong>Hũ không có lỗ thoát nước, nên tưới ít, chỉ giữ đất ẩm.</strong></p> },
  { id: 'nay-mam', t: 'Chờ nảy mầm', art: 'plant', photo: 'huong-dan-7-nay-mam.webp',
    body: <>
      <p>Hạt chia, hạt hướng dương, hạt sao nhái: số ngày nảy mầm theo bao bì của nơi bán hạt (đang cập nhật).</p>
      <p className="small muted"><em>Theo thông tin của nơi bán hạt; Hũ Thương chưa thử nghiệm thực tế. Thời gian thật tùy nhiệt độ và ánh sáng, không phải hạt nào cũng nảy mầm.</em></p>
    </> },
  { id: 'cham-cay', t: 'Chăm cây', art: 'plant', photo: 'huong-dan-8-cham-cay.webp',
    body: <p>Phun sương khi mặt đất khô. Khi cây cao và chật hũ, chuyển cây sang chậu lớn hơn có lỗ thoát nước.</p> },
  { id: 'gui-lai', t: 'Khi không dùng hũ nữa', art: ['do-rieng', 'do-rieng', 'do-rieng'], photo: 'huong-dan-9-gui-lai.webp',
    body: <><p>Gửi lại hũ cho Hũ Thương để nhận voucher 20.000đ.</p><Link className="btn btn-ghost" href="/gui-lai-hu">Gửi lại hũ</Link></> },
];

const QA = [
  ['Sau thời gian trên vẫn chưa thấy mầm?', 'Kiểm tra đất có quá khô hoặc quá ướt không, và có đủ ánh sáng không. Chờ thêm vài ngày.'],
  ['Mặt đất có mốc trắng?', 'Tưới quá nhiều và thiếu thông gió. Mở nắp, đặt nơi thoáng, giảm tưới và hớt bỏ lớp mốc.'],
  ['Để trong phòng máy lạnh được không?', 'Được, nếu gần cửa sổ có ánh sáng. Máy lạnh làm đất khô nhanh, nên kiểm tra độ ẩm thường hơn.'],
  ['Có đậy nắp khi trồng không?', 'Không. Để hở để cây có không khí.'],
];

export default function GuidePage() {
  return (
    <div className="container">
      <GuideTracker ids={STEPS.map((s) => s.id)} />
      <header style={{ paddingTop: 40 }}>
        <h1>Dùng quà Hũ Thương thế nào?</h1>
        <p>Chiếc hũ bạn nhận được có hai cuộc đời: lần đầu là món quà, lần sau là chậu cây nhỏ. Làm theo các bước dưới đây nhé.</p>
      </header>
      <nav className="toc" aria-label="Các bước">
        {STEPS.map((s, i) => <a key={s.id} href={`#${s.id}`}>{i + 1}. {s.t}</a>)}
      </nav>
      {STEPS.map((s, i) => (
        <section key={s.id} id={s.id} className="guide-step" aria-labelledby={`${s.id}-t`}>
          <div className="media">
            <div className="photo-missing">
              <div style={{ width: '45%' }}><JarArt variant={s.art} /></div>
              <span className="small" style={{ position: 'absolute', bottom: 8 }}>Ảnh cần thay: {s.photo}</span>
            </div>
          </div>
          <div>
            <span className="step-num">{i + 1}</span>
            <h2 id={`${s.id}-t`} style={{ fontSize: 28 }}>{s.t}</h2>
            {s.body}
          </div>
        </section>
      ))}
      <section className="section" aria-labelledby="hoi-nhanh">
        <h2 id="hoi-nhanh">Hỏi nhanh về trồng cây</h2>
        {QA.map(([q, a]) => <details key={q} className="acc"><summary>{q}</summary><p>{a}</p></details>)}
        <p style={{ marginTop: 24 }}><Link className="btn btn-ghost" href="/tu-ghep-hu?o=do-rieng,do-rieng,do-rieng&che-do=chau-cay">Xem hũ thành chậu cây bằng 3D/AR</Link></p>
      </section>
    </div>
  );
}
