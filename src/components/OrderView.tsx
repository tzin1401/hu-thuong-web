'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import type { OrderView as Order } from '@/lib/server/orders';
import { formatVnd, fmtDate, fmtDateTime } from '@/lib/domain/format';
import { ORDER_LABEL, PAY_LABEL, TIMELINE } from '@/lib/domain/status';
import { MENU_BY_CODE, SOCIAL, type MenuCode } from '@/lib/catalog';
import { optionsText } from '@/lib/domain/pricing';
import { api } from '@/lib/client/api';
import { showToast } from '@/lib/client/store';
import JarArt, { variantOf } from './JarArt';

const copy = (text: string) => navigator.clipboard?.writeText(text).then(() => showToast('Đã chép'), () => showToast('Chưa chép được', true));

function CopyRow({ label, value, copyValue }: { label: string; value: string; copyValue?: string }) {
  return (
    <div className="copy-row">
      <span><span className="small muted">{label}</span><br /><strong>{value}</strong></span>
      {copyValue !== undefined && <button type="button" className="btn btn-ghost btn-sm" onClick={() => copy(copyValue)} aria-label={`Chép ${label}`}>Chép</button>}
    </div>
  );
}

function Headline({ o }: { o: Order }) {
  const fanpage = SOCIAL.messenger || SOCIAL.facebook;
  const contact = fanpage ? <a href={fanpage} target="_blank" rel="noopener noreferrer">Fanpage</a> : 'Fanpage';
  if (o.trang_thai_don === 'DA_HUY')
    return <><h1>Đơn {o.ma_don}</h1><div className="notice error">Đơn đã hủy.{o.ly_do_huy ? ` Lý do: ${o.ly_do_huy}` : ''}</div></>;
  if (o.phuong_thuc === 'cod')
    return (
      <>
        <svg className="check-draw" width="56" height="56" viewBox="0 0 56 56" aria-hidden><circle cx="28" cy="28" r="26" fill="none" stroke="var(--success)" strokeWidth="2" /><path d="M17 29 l7 7 l15 -16" fill="none" stroke="var(--success)" strokeWidth="3" /></svg>
        <h1>Đơn {o.ma_don}</h1>
        <p>Đặt hàng thành công! Bạn sẽ trả <strong>{formatVnd(o.tong)}</strong> khi nhận hàng. Hũ Thương có thể gọi xác nhận trước khi giao.</p>
      </>
    );
  switch (o.trang_thai_tt) {
    case 'CHO_THANH_TOAN':
      return (
        <>
          <h1>Đơn {o.ma_don} đã được tạo</h1>
          <p>Quét mã để thanh toán <strong>{formatVnd(o.tong)}</strong>. Giữ đúng nội dung chuyển khoản để Hũ Thương nhận ra đơn của bạn.</p>
          {o.chua_nhan_duoc && <div className="notice error">Hũ Thương chưa thấy giao dịch khớp với đơn này. Vui lòng kiểm tra lại số tiền và nội dung, hoặc nhắn {contact} kèm ảnh giao dịch.</div>}
        </>
      );
    case 'CHO_DOI_SOAT':
      return <><h1>Đơn {o.ma_don}</h1><div className="notice">Hũ Thương đang kiểm tra giao dịch. Thường mất dưới 2 giờ (8h–22h). Trang này sẽ tự cập nhật.</div></>;
    case 'HET_HAN':
      return <><h1>Đơn {o.ma_don}</h1><div className="notice error">Đơn đã hết hạn vì chưa nhận được thanh toán trong 24 giờ. Nếu bạn đã chuyển khoản, nhắn Hũ Thương qua {contact} kèm ảnh giao dịch.</div></>;
    case 'HOAN_TIEN':
      return <><h1>Đơn {o.ma_don}</h1><div className="notice">Đã hoàn tiền cho đơn này.</div></>;
    default:
      return (
        <>
          <svg className="check-draw" width="56" height="56" viewBox="0 0 56 56" aria-hidden><circle cx="28" cy="28" r="26" fill="none" stroke="var(--success)" strokeWidth="2" /><path d="M17 29 l7 7 l15 -16" fill="none" stroke="var(--success)" strokeWidth="3" /></svg>
          <h1>Đơn {o.ma_don}</h1>
          <p>Đã nhận thanh toán. Cảm ơn bạn! Hũ của bạn đang được chuẩn bị.</p>
        </>
      );
  }
}

function QrPanel({ o, token, onClaimed }: { o: Order; token: string; onClaimed: () => void }) {
  const [busy, setBusy] = useState(false);
  const qr = o.qr;
  if (!qr) return null;
  if (qr.thieu_cau_hinh)
    return <div className="notice error">Hũ Thương chưa cấu hình tài khoản nhận tiền. Vui lòng nhắn Fanpage kèm mã đơn để được hướng dẫn thanh toán.</div>;
  const [time, day] = fmtDateTime(o.het_han_luc!).split(' ');
  const claim = async () => {
    setBusy(true);
    const r = await api(`/api/orders/${o.ma_don}/da-chuyen-khoan?t=${encodeURIComponent(token)}`, {});
    setBusy(false);
    if (r.ok) onClaimed(); else showToast(r.error.message, true);
  };
  return (
    <section className="card pay-grid" aria-label="Thanh toán chuyển khoản">
      <div className="stack center">
        <div className="qr-box"><img src={qr.anh} alt={`Mã VietQR thanh toán ${formatVnd(qr.so_tien)} cho đơn ${o.ma_don}`} /></div>
        <a className="btn btn-ghost btn-sm" href={qr.anh} download={`${o.ma_don}.png`}>Tải ảnh QR</a>
      </div>
      <div className="stack">
        <div>
          <CopyRow label="Ngân hàng" value={qr.ngan_hang} />
          <CopyRow label="Số tài khoản" value={qr.so_tk} copyValue={qr.so_tk} />
          <CopyRow label="Chủ tài khoản" value={qr.chu_tk} />
          <CopyRow label="Số tiền" value={formatVnd(qr.so_tien)} copyValue={String(qr.so_tien)} />
          <CopyRow label="Nội dung" value={qr.noi_dung} copyValue={qr.noi_dung} />
        </div>
        {o.trang_thai_tt === 'CHO_THANH_TOAN' && (
          <button className="btn btn-pay" onClick={claim} disabled={busy}>{busy ? <><span className="spinner" /> Đang xử lý…</> : 'Tôi đã chuyển khoản'}</button>
        )}
        <p className="small muted" style={{ margin: 0 }}>Đơn được giữ đến {time} ngày {day.slice(0, 5)} (24 giờ).</p>
        <p className="small muted" style={{ margin: 0 }}>Hũ Thương không bao giờ yêu cầu bạn chuyển tiền vào tài khoản khác ngoài tài khoản hiện ở đây.</p>
      </div>
    </section>
  );
}

export function OrderBody({ o, token, onChange }: { o: Order; token?: string; onChange?: () => void }) {
  const idx = TIMELINE.findIndex((t) => t.status === o.trang_thai_don);
  const timeOf = (s: string) => o.lich_su.filter((h) => h.sang === s).at(-1)?.luc ?? (s === 'MOI' ? o.tao_luc : null);
  const guideUrl = typeof window === 'undefined' ? '/huong-dan' : `${location.origin}/huong-dan`;
  return (
    <div className="stack" style={{ gap: 24 }}>
      <div><Headline o={o} /></div>
      {token && <QrPanel o={o} token={token} onClaimed={() => onChange?.()} />}

      <div className="checkout" style={{ paddingTop: 0 }}>
        <section className="card stack" aria-label="Món trong đơn">
          {o.items.map((it, i) => (
            <div key={i} className="line-item">
              <div className="thumb"><JarArt variant={variantOf(it.sku, it.cau_hinh as MenuCode[] | null)} className="media-fill" /></div>
              <div>
                <strong>{it.ten}</strong>
                {it.cau_hinh && <div className="small muted">{it.cau_hinh.map((c, k) => `Ô ${k + 1}: ${MENU_BY_CODE[c as MenuCode]?.tenNgan ?? c}`).join(' · ')}</div>}
                {optionsText(it.tuy_chon).map((t) => <div key={t} className="small muted">{t}</div>)}
                {it.tuy_chon?.loi && <div className="small card-msg">“{it.tuy_chon.loi}”</div>}
                <div className="small muted">{formatVnd(it.don_gia)} × {it.so_luong}</div>
              </div>
            </div>
          ))}
          <div className="totals">
            <div><span>Tạm tính</span><span>{formatVnd(o.tam_tinh)}</span></div>
            {o.giam_gia > 0 && <div><span>Giảm giá{o.ma_giam_gia ? ` (${o.ma_giam_gia})` : ''}</span><span>−{formatVnd(o.giam_gia)}</span></div>}
            <div><span>Phí giao hàng</span><span>{formatVnd(o.phi_giao)}</span></div>
            <div className="grand"><span>Tổng</span><span>{formatVnd(o.tong)}</span></div>
          </div>
        </section>
        <aside className="card stack">
          <div>
            <h2 style={{ fontSize: 22 }}>Trạng thái</h2>
            <p className="small" style={{ margin: '0 0 12px' }}>Thanh toán: <strong>{PAY_LABEL[o.trang_thai_tt]}</strong> · Đơn: <strong>{ORDER_LABEL[o.trang_thai_don]}</strong></p>
            {o.trang_thai_don !== 'DA_HUY' && (
              <ol className="timeline">
                {TIMELINE.map((t, i) => {
                  const at = i <= idx ? timeOf(t.status) : null;
                  return (
                    <li key={t.status} className={i < idx ? 'done' : i === idx ? 'now' : ''} aria-current={i === idx ? 'step' : undefined}>
                      <span>{t.label}{at && <span className="small muted"> · {fmtDateTime(at)}</span>}</span>
                    </li>
                  );
                })}
              </ol>
            )}
            {o.ma_van_don && <p className="small">Mã vận đơn Viettel Post: <strong>{o.ma_van_don}</strong></p>}
          </div>
          <div className="small">
            <div className="muted">Giao tới</div>
            <div>{o.nguoi_nhan.ten} · {o.nguoi_nhan.sdt}</div>
            <div>{o.dia_chi}</div>
            {o.ngay_muon_nhan && <div>Ngày muốn nhận: {fmtDate(o.ngay_muon_nhan)}</div>}
            <div>Thanh toán: {o.phuong_thuc === 'qr' ? 'Chuyển khoản QR' : 'Khi nhận hàng (COD)'}</div>
          </div>
        </aside>
      </div>

      <section className="strip">
        <p style={{ margin: 0 }}>Gửi quà cho người khác? Chuyển họ link hướng dẫn: <button className="btn-text" onClick={() => copy(guideUrl)}>{guideUrl.replace(/^https?:\/\//, '')}</button></p>
        <div className="row">
          <Link className="btn btn-ghost" href="/huong-dan">Hướng dẫn dùng quà</Link>
          <Link className="btn btn-ghost" href="/tra-cuu-don">Tra cứu đơn</Link>
        </div>
      </section>
    </div>
  );
}

export default function OrderPage() {
  const { ma } = useParams<{ ma: string }>();
  const token = useSearchParams().get('t') ?? '';
  const [o, setO] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    const r = await api<Order>(`/api/orders/${encodeURIComponent(ma)}?t=${encodeURIComponent(token)}`);
    if (r.ok) setO(r.data); else if (r.status === 404) setError('Không tìm thấy đơn hàng. Kiểm tra lại đường dẫn hoặc tra cứu bằng mã đơn và số điện thoại.');
  }, [ma, token]);
  useEffect(() => { load(); }, [load]);
  // Đơn chuyển khoản đang chờ: tự cập nhật mỗi 15 giây khi trang đang mở
  const waiting = o?.phuong_thuc === 'qr' && o.trang_thai_don !== 'DA_HUY' && (o.trang_thai_tt === 'CHO_THANH_TOAN' || o.trang_thai_tt === 'CHO_DOI_SOAT');
  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(() => document.visibilityState === 'visible' && load(), 15000);
    return () => clearInterval(t);
  }, [waiting, load]);
  if (error) return <div className="container section center"><h1>Đơn hàng</h1><p style={{ margin: '0 auto 24px' }}>{error}</p><Link className="btn" href="/tra-cuu-don">Tra cứu đơn</Link></div>;
  if (!o) return <div className="container section"><span className="spinner" /> Đang tải đơn…</div>;
  return <div className="container" style={{ paddingTop: 32 }}><OrderBody o={o} token={token} onChange={load} /></div>;
}
