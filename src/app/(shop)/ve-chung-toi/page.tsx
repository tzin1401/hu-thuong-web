import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Về Hũ Thương', description: 'Câu chuyện thương hiệu Hũ Thương và thông tin dự án học tập.' };

export default function AboutPage() {
  return (
    <div className="container prose" style={{ paddingTop: 40 }}>
      <h1>Về Hũ Thương</h1>
      <p>Hũ Thương bắt đầu từ một câu hỏi: làm sao để món quà không bị bỏ quên sau khi mở? Câu trả lời là một chiếc hũ thủy tinh, một tấm thiệp có hạt giống bên trong và vài viên đất nén. Người nhận dùng hết quà thì gieo thiệp, chiếc hũ thành chậu cây, và tình cảm của người tặng được giữ lại lâu hơn. Đó là ý nghĩa của câu <em>Made to be loved twice.</em></p>
      <h2>Bốn điều Hũ Thương giữ</h2>
      <ol>
        <li>Dấu ấn riêng của người tặng.</li>
        <li>Mua đủ trong một lần.</li>
        <li>Xem thử trước khi mua.</li>
        <li>Quà có cuộc đời thứ hai.</li>
      </ol>
      <h2>Đội ngũ</h2>
      <ul>
        <li>Nguyễn Lê Thế Phong (nhóm trưởng)</li>
        <li>Phạm Thị Ngọc Trinh</li>
      </ul>
      <h2>Thông tin dự án</h2>
      <p>Hũ Thương là dự án học tập môn Thương mại điện tử (IS334), Nhóm 5, Trường Đại học Công nghệ Thông tin – ĐHQG TP.HCM, học kỳ 1 năm học 2026–2027.</p>
      <h2>Ghi nguồn</h2>
      <ul>
        <li>Phông chữ Cormorant Garamond và Be Vietnam Pro (SIL Open Font License).</li>
        <li>Mô hình 3D hũ, bánh kẹo và cây non do nhóm dựng bằng script từ kích thước đo thật.</li>
      </ul>
    </div>
  );
}
