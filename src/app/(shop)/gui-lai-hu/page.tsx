import type { Metadata } from 'next';
import Link from 'next/link';
import { ReturnForm } from '@/components/ContentClient';

export const metadata: Metadata = {
  title: 'Gửi lại hũ, nhận voucher 20.000đ',
  description: 'Gửi lại hũ thủy tinh không dùng nữa, Hũ Thương làm sạch, kiểm tra và bán lại.',
};

const STEPS = [
  ['Đăng ký', 'bằng biểu mẫu bên dưới.'],
  ['Gửi hũ', 'qua bưu cục, mang tới điểm nhận ở TP.HCM (Hũ Thương nhắn địa chỉ sau khi bạn đăng ký), hoặc gửi kèm khi nhận đơn sau.'],
  ['Kiểm tra', 'nứt, mẻ, nắp, ron.'],
  ['Làm sạch', 'rửa, khử trùng, dán nhãn "hũ tái sử dụng".'],
  ['Phân loại', 'Đạt thì bán lại; Không đạt thì gửi tái chế thủy tinh.'],
  ['Bán lại', 'Hũ trống tái sử dụng 59.000đ.'],
];

export default function ReturnPage() {
  return (
    <div className="container" style={{ paddingTop: 40 }}>
      <h1>Gửi lại hũ, nhận voucher 20.000đ</h1>
      <p>Hũ thủy tinh dùng được nhiều lần. Nếu bạn không dùng hũ nữa, gửi lại cho Hũ Thương. Hũ đạt yêu cầu sẽ được làm sạch và bán lại dưới dạng <Link href="/san-pham/hu-trong-tai-su-dung">Hũ trống tái sử dụng</Link>.</p>
      <ol className="steps" style={{ listStyle: 'none', padding: 0, margin: '32px 0' }}>
        {STEPS.map(([t, d], i) => (
          <li key={t} className="card">
            <span className="step-num">{i + 1}</span>
            <p style={{ margin: '8px 0 0' }}><strong>{t}</strong>: {d}</p>
          </li>
        ))}
      </ol>
      <div className="notice" style={{ marginBottom: 24 }}>
        <strong>Điều kiện:</strong> Hũ của Hũ Thương, còn nắp, không nứt hay mẻ. Mỗi hũ đạt yêu cầu nhận 1 voucher 20.000đ cho đơn từ 99.000đ.
      </div>
      <h2>Đăng ký gửi lại hũ</h2>
      <ReturnForm />
      <p className="small muted" style={{ marginTop: 16 }}>Phí gửi hũ qua bưu cục do bạn trả. Hũ Thương không nhận hũ của thương hiệu khác.</p>
    </div>
  );
}
