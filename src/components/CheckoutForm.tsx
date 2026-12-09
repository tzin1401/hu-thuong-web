'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { HCM, REUSED_SKU, XMAS_SKU } from '@/lib/catalog';
import { PROVINCES } from '@/lib/domain/provinces';
import { normalizePhone } from '@/lib/domain/phone';
import { formatVnd, fmtDayMonth } from '@/lib/domain/format';
import { deliveryWindow, hasMacaron, MSG } from '@/lib/domain/rules';
import { quote as localQuote } from '@/lib/domain/pricing';
import { clearCart, removeItem, sessionFlag, setQty, useStore } from '@/lib/client/store';
import { session, source } from '@/lib/client/track';
import { useStock } from '@/lib/client/useStock';
import { api, toApiItems, type Quote } from '@/lib/client/api';
import CartLines from './CartLines';

type Fields = Record<string, string>;
const empty = { ten: '', sdt: '', email: '', nn_ten: '', nn_sdt: '', tinh: '', phuong_xa: '', so_nha_duong: '', ngay: '', ghi_chu: '' };

export default function CheckoutForm() {
  const router = useRouter();
  const { items, ready } = useStore();
  const stock = useStock();
  const [f, setF] = useState(empty);
  const [giaoCho, setGiaoCho] = useState<'toi' | 'nguoi_nhan'>('toi');
  const [pt, setPt] = useState<'qr' | 'cod' | ''>('');
  const [dongY, setDongY] = useState(false);
  const [vInput, setVInput] = useState('');
  const [voucher, setVoucher] = useState('');
  const [q, setQ] = useState<Quote | null>(null);
  const [errors, setErrors] = useState<Fields>({});
  const [topError, setTopError] = useState<React.ReactNode>(null);
  const [sending, setSending] = useState(false);
  const opened = useRef(0);
  useEffect(() => { opened.current = Date.now(); }, []);

  const macaron = hasMacaron(localQuote(items).lines);
  // Chỉ đọc giờ hiện tại ở trình duyệt (ready), không đọc lúc dựng sẵn trang
  const win = useMemo(() => (ready ? deliveryWindow(f.tinh || HCM, new Date()) : { min: '', max: '' }), [f.tinh, ready]);

  // Báo giá từ máy chủ mỗi khi giỏ, tỉnh hoặc mã giảm giá đổi
  const itemsKey = JSON.stringify(toApiItems(items));
  useEffect(() => {
    if (!items.length) return;
    let live = true;
    const t = setTimeout(async () => {
      const r = await api<Quote>('/api/quote', { items: JSON.parse(itemsKey), tinh: f.tinh || null, voucher: voucher || undefined });
      if (!live || !r.ok) return;
      setQ(r.data);
      if (voucher && !r.data.voucher) {
        setErrors((e) => ({ ...e, voucher: r.data.loi.find((m) => m.startsWith('Mã')) ?? 'Mã không đúng hoặc đã hết hạn.' }));
        setVoucher('');
      }
    }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [itemsKey, f.tinh, voucher, items.length]);

  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setF({ ...f, [k]: e.target.value });
    if (errors[k]) setErrors({ ...errors, [k]: '' });
  };

  function validate(): Fields {
    const e: Fields = {};
    if (f.ten.trim().length < 2 || f.ten.trim().length > 50) e.ten = 'Vui lòng nhập họ và tên (2–50 ký tự).';
    if (!normalizePhone(f.sdt)) e.sdt = 'Số điện thoại chưa đúng. Ví dụ: 0901234567.';
    if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Email chưa đúng định dạng.';
    if (giaoCho === 'nguoi_nhan') {
      if (f.nn_ten.trim().length < 2 || f.nn_ten.trim().length > 50) e.ten_nguoi_nhan = 'Vui lòng nhập họ và tên người nhận (2–50 ký tự).';
      if (!normalizePhone(f.nn_sdt)) e.sdt_nguoi_nhan = 'Số điện thoại chưa đúng. Ví dụ: 0901234567.';
    }
    if (!f.tinh) e.tinh = 'Vui lòng chọn tỉnh/thành phố.';
    if (f.phuong_xa.trim().length < 2) e.phuong_xa = 'Vui lòng chọn phường/xã.';
    if (f.so_nha_duong.trim().length < 5) e.so_nha_duong = 'Vui lòng nhập số nhà và tên đường.';
    if (f.ngay) {
      if (f.ngay < win.min) e.ngay_muon_nhan = `Ngày nhận sớm nhất là ${fmtDayMonth(win.min)}.`;
      else if (f.ngay > win.max) e.ngay_muon_nhan = `Ngày nhận muộn nhất là ${fmtDayMonth(win.max)}.`;
      else if (stock?.ngay_kin.includes(f.ngay)) e.ngay_muon_nhan = `Ngày ${fmtDayMonth(f.ngay)} đã nhận đủ đơn. Vui lòng chọn ngày khác.`;
    } else if (macaron) e.ngay_muon_nhan = MSG.macaronDate;
    if (!pt) e.phuong_thuc = 'Vui lòng chọn phương thức thanh toán.';
    if (!dongY) e.dong_y = 'Vui lòng đồng ý với chính sách để đặt hàng.';
    return e;
  }

  const focusFirst = (e: Fields) => {
    const k = Object.keys(e).find((x) => e[x]);
    if (k) setTimeout(() => document.querySelector<HTMLElement>(`[data-f="${k}"]`)?.focus(), 0);
  };

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    setTopError(null);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return focusFirst(e);
    if (!q || q.phi_giao === null || q.loi.length) {
      setTopError(q?.loi[0] ?? 'Đang tính tổng tiền, vui lòng thử lại.');
      return;
    }
    setSending(true);
    const honeypot = (ev.currentTarget.elements.namedItem('website') as HTMLInputElement).value;
    const r = await api<{ ma_don: string; token: string; url: string }>('/api/orders', {
      khach: { ten: f.ten.trim(), sdt: f.sdt, email: f.email.trim() || undefined },
      giao_cho: giaoCho,
      nguoi_nhan: giaoCho === 'nguoi_nhan' ? { ten: f.nn_ten.trim(), sdt: f.nn_sdt } : undefined,
      dia_chi: { tinh: f.tinh, phuong_xa: f.phuong_xa.trim(), so_nha_duong: f.so_nha_duong.trim() },
      ngay_muon_nhan: f.ngay || undefined,
      ghi_chu: f.ghi_chu.trim() || undefined,
      items: toApiItems(items),
      voucher: voucher || undefined,
      phuong_thuc: pt,
      dong_y: dongY,
      gia_khach_thay: q.tong,
      phien: session(), nguon: source(), da_xem_ar: sessionFlag('ar'),
      t_mo: opened.current, website: honeypot,
    });
    if (r.ok) {
      clearCart();
      router.push(r.data.url);
      return;
    }
    setSending(false);
    const err = r.error;
    if (err.fields) { setErrors(err.fields); focusFirst(err.fields); }
    if (err.code === 'GIA_THAY_DOI') setQ(q && err.tong ? { ...q, tong: err.tong } : q);
    if (err.code === 'HET_HANG' && (err.sku === XMAS_SKU || err.sku === REUSED_SKU)) {
      const line = items.find((i) => i.sku === err.sku);
      if (line) (err.con ? setQty(line.id, err.con) : removeItem(line.id));
    }
    if (err.code === 'MACARON_CHI_HCM')
      setTopError(<>{err.message} <Link href="/gio-hang">Sửa giỏ hàng</Link></>);
    else if (err.code === 'MANG') setTopError('Chưa gửi được đơn. Thông tin của bạn vẫn còn, vui lòng thử lại.');
    else if (!err.fields || err.code !== 'VALIDATION') setTopError(err.message);
  }

  if (!ready) return <div className="container section"><span className="spinner" /></div>;
  if (!items.length)
    return (
      <div className="container section center">
        <h1>Đặt hàng</h1>
        <p className="muted" style={{ margin: '0 auto 24px' }}>Giỏ hàng đang trống.</p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <Link className="btn btn-ghost" href="/#hu-co-san">Xem hũ có sẵn</Link>
          <Link className="btn" href="/tu-ghep-hu">Tự ghép hũ</Link>
        </div>
      </div>
    );

  const err = (k: string) => errors[k] ? <span id={`${k}-err`} className="err">{errors[k]}</span> : null;
  const a = (k: string) => ({ 'data-f': k, 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `${k}-err` : undefined });

  return (
    <form className="container checkout" style={{ paddingTop: 32 }} onSubmit={submit} noValidate>
      <div className="stack" style={{ gap: 32 }}>
        <h1 style={{ margin: 0 }}>Đặt hàng</h1>
        {/* Bẫy bot: người dùng không nhìn thấy ô này */}
        <div aria-hidden="true" style={{ position: 'absolute', left: -9999, width: 1, height: 1, overflow: 'hidden' }}>
          <label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label>
        </div>

        <fieldset className="form-block" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend><h2 style={{ fontSize: 26 }}>Thông tin người đặt</h2></legend>
          <div className="form-grid two">
            <div className="field"><label htmlFor="ten">Họ tên</label><input id="ten" className="input" autoComplete="name" value={f.ten} onChange={set('ten')} {...a('ten')} />{err('ten')}</div>
            <div className="field"><label htmlFor="sdt">Số điện thoại</label><input id="sdt" className="input" inputMode="tel" autoComplete="tel" value={f.sdt} onChange={set('sdt')} {...a('sdt')} />{err('sdt')}</div>
          </div>
          <div className="field"><label htmlFor="email">Email (không bắt buộc)</label><input id="email" type="email" className="input" autoComplete="email" value={f.email} onChange={set('email')} {...a('email')} />{err('email')}</div>
        </fieldset>

        <fieldset className="form-block" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend><h2 style={{ fontSize: 26 }}>Giao hàng</h2></legend>
          <div className="form-grid two" role="radiogroup" aria-label="Giao cho ai">
            <label className="radio-card"><input type="radio" name="giao_cho" checked={giaoCho === 'toi'} onChange={() => setGiaoCho('toi')} /> Giao cho tôi</label>
            <label className="radio-card"><input type="radio" name="giao_cho" checked={giaoCho === 'nguoi_nhan'} onChange={() => setGiaoCho('nguoi_nhan')} /> Giao thẳng cho người nhận</label>
          </div>
          {giaoCho === 'nguoi_nhan' && (
            <>
              <p className="notice" style={{ margin: 0 }}>Hũ sẽ được giao thẳng tới người nhận, bạn sẽ không tự bỏ thêm đồ riêng vào hũ được.</p>
              <div className="form-grid two">
                <div className="field"><label htmlFor="nn_ten">Họ tên người nhận</label><input id="nn_ten" className="input" value={f.nn_ten} onChange={set('nn_ten')} {...a('ten_nguoi_nhan')} />{err('ten_nguoi_nhan')}</div>
                <div className="field"><label htmlFor="nn_sdt">Số điện thoại người nhận</label><input id="nn_sdt" className="input" inputMode="tel" value={f.nn_sdt} onChange={set('nn_sdt')} {...a('sdt_nguoi_nhan')} />{err('sdt_nguoi_nhan')}</div>
              </div>
            </>
          )}
          <div className="form-grid two">
            <div className="field">
              <label htmlFor="tinh">Tỉnh/Thành phố</label>
              <select id="tinh" className="select" value={f.tinh} onChange={set('tinh')} autoComplete="address-level1" {...a('tinh')}>
                <option value="" disabled>Chọn tỉnh/thành phố</option>
                {PROVINCES.map((p) => <option key={p}>{p}</option>)}
              </select>{err('tinh')}
            </div>
            {/* shortcut: phường/xã nhập tay vì chưa có danh sách 3.321 phường/xã sau sáp nhập 2025; thêm danh sách nếu Viettel Post hay giao sai */}
            <div className="field"><label htmlFor="phuong_xa">Phường/Xã</label><input id="phuong_xa" className="input" placeholder="Ví dụ: Phường Bến Thành" value={f.phuong_xa} onChange={set('phuong_xa')} autoComplete="address-level3" {...a('phuong_xa')} />{err('phuong_xa')}</div>
          </div>
          <div className="field"><label htmlFor="so_nha_duong">Số nhà, tên đường</label><input id="so_nha_duong" className="input" value={f.so_nha_duong} onChange={set('so_nha_duong')} autoComplete="street-address" {...a('so_nha_duong')} />{err('so_nha_duong')}</div>
          <div className="field">
            <label htmlFor="ngay">Ngày muốn nhận {macaron ? '(bắt buộc vì đơn có macaron)' : '(không bắt buộc)'}</label>
            <input id="ngay" type="date" className="input" min={win.min} max={win.max} value={f.ngay} onChange={set('ngay')} {...a('ngay_muon_nhan')} />
            <span className="hint">Sớm nhất ngày {fmtDayMonth(win.min)}. Hũ Thương xếp hũ 1–2 ngày rồi giao qua Viettel Post.</span>
            {err('ngay_muon_nhan')}
          </div>
          <div className="field"><label htmlFor="ghi_chu">Ghi chú (không bắt buộc)</label><textarea id="ghi_chu" className="textarea" rows={2} maxLength={200} value={f.ghi_chu} onChange={set('ghi_chu')} {...a('ghi_chu')} />{err('ghi_chu')}</div>
        </fieldset>

        <fieldset className="form-block" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend><h2 style={{ fontSize: 26 }}>Thanh toán</h2></legend>
          <label className="radio-card"><input type="radio" name="pt" checked={pt === 'qr'} onChange={() => { setPt('qr'); setErrors({ ...errors, phuong_thuc: '' }); }} data-f="phuong_thuc" />
            <span><strong>Chuyển khoản qua mã QR</strong><br /><span className="small muted">Quét mã bằng app ngân hàng, số tiền và nội dung được điền sẵn.</span></span></label>
          <label className="radio-card"><input type="radio" name="pt" checked={pt === 'cod'} onChange={() => { setPt('cod'); setErrors({ ...errors, phuong_thuc: '' }); }} />
            <span><strong>Thanh toán khi nhận hàng (COD)</strong><br /><span className="small muted">Trả tiền mặt cho nhân viên giao hàng.</span></span></label>
          {err('phuong_thuc')}
          <label className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
            <input type="checkbox" checked={dongY} onChange={(e) => { setDongY(e.target.checked); setErrors({ ...errors, dong_y: '' }); }} style={{ marginTop: 4 }} {...a('dong_y')} />
            <span>Tôi đã đọc và đồng ý với <Link href="/chinh-sach/doi-tra" target="_blank">Chính sách đổi trả</Link> và <Link href="/chinh-sach/bao-mat" target="_blank">Chính sách bảo mật</Link>.</span>
          </label>
          {err('dong_y')}
        </fieldset>
      </div>

      <aside className="card stack">
        <h2 style={{ fontSize: 24, margin: 0 }}>Đơn của bạn</h2>
        <CartLines items={items} />
        <div className="row" style={{ flexWrap: 'nowrap' }}>
          <input className="input" placeholder="Nhập mã giảm giá" aria-label="Mã giảm giá" value={vInput}
            onChange={(e) => { setVInput(e.target.value.toUpperCase()); setErrors({ ...errors, voucher: '' }); }} {...a('voucher')} />
          <button type="button" className="btn btn-ghost" onClick={() => setVoucher(vInput.trim())} disabled={!vInput.trim()}>Áp dụng</button>
        </div>
        {err('voucher')}
        {q?.voucher && <div className="notice ok">Đã áp dụng mã {q.voucher}: −{formatVnd(q.giam_gia)}</div>}
        <div className="totals" aria-live="polite">
          <div><span>Tạm tính</span><span>{formatVnd(q?.tam_tinh ?? localQuote(items).tamTinh)}</span></div>
          {!!q?.giam_gia && <div><span>Giảm giá</span><span>−{formatVnd(q.giam_gia)}</span></div>}
          <div><span>Phí giao hàng</span><span>{q?.phi_giao != null ? formatVnd(q.phi_giao) : 'Chọn tỉnh/thành'}</span></div>
          <div className="grand"><span>Tổng</span><span>{q?.phi_giao != null ? formatVnd(q.tong) : '—'}</span></div>
        </div>
        {q?.canh_bao.map((m) => <div key={m} className="notice">{m}</div>)}
        {q?.loi.filter((m) => !m.startsWith('Mã')).map((m) => <div key={m} className="notice error" role="alert">{m} {m === MSG.macaron && <Link href="/gio-hang">Sửa giỏ hàng</Link>}</div>)}
        {topError && <div className="notice error" role="alert">{topError}</div>}
        <button className="btn btn-pay btn-block" disabled={sending}>
          {sending ? <><span className="spinner" /> Đang xử lý…</> : `Đặt hàng${q?.phi_giao != null ? ' · ' + formatVnd(q.tong) : ''}`}
        </button>
      </aside>
    </form>
  );
}
