'use client';
import { useEffect, useState } from 'react';
import { track } from '@/lib/client/track';
import { normalizePhone } from '@/lib/domain/phone';

// Ghi bước sâu nhất người đọc cuộn tới trên trang Hướng dẫn (guide_view)
export function GuideTracker({ ids }: { ids: string[] }) {
  useEffect(() => {
    let deepest = 0;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) deepest = Math.max(deepest, ids.indexOf(e.target.id) + 1);
    }, { threshold: 0.4 });
    ids.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    const send = () => deepest && track('guide_view', { buoc_xa_nhat: deepest });
    window.addEventListener('pagehide', send);
    return () => { io.disconnect(); window.removeEventListener('pagehide', send); send(); };
  }, [ids]);
  return null;
}

// Biểu mẫu Gửi lại hũ (§4.9, C.8)
export function ReturnForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [msg, setMsg] = useState('');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const f: Record<string, string> = {};
    const ten = String(form.get('ten') ?? '').trim();
    if (ten.length < 2 || ten.length > 50) f.ten = 'Vui lòng nhập họ và tên (2–50 ký tự).';
    if (!normalizePhone(form.get('sdt'))) f.sdt = 'Số điện thoại chưa đúng. Ví dụ: 0901234567.';
    if (!form.get('cach_gui')) f.cach_gui = 'Vui lòng chọn cách gửi.';
    const anh = form.get('anh');
    if (anh instanceof File && anh.size > 3 * 1024 * 1024) f.anh = 'Ảnh phải là jpg, png hoặc webp, tối đa 3 MB.';
    setErrors(f);
    if (Object.keys(f).length) return;
    setState('sending'); setMsg('');
    try {
      const r = await fetch('/api/returns', { method: 'POST', body: form });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setErrors(j.error?.fields ?? {}); setMsg(j.error?.message ?? 'Chưa gửi được. Vui lòng thử lại.'); setState('idle'); return; }
      setState('done');
    } catch {
      setMsg('Chưa gửi được. Thông tin của bạn vẫn còn, vui lòng thử lại.'); setState('idle');
    }
  }
  if (state === 'done') return <div className="notice ok" role="status">Đã nhận đăng ký. Hũ Thương sẽ nhắn bạn qua số điện thoại trong 24 giờ.</div>;
  const err = (k: string) => errors[k] && <span id={`${k}-err`} className="err">{errors[k]}</span>;
  const inv = (k: string) => ({ 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `${k}-err` : undefined });
  return (
    <form className="form-block card" onSubmit={submit} noValidate>
      <div className="form-grid two">
        <div className="field"><label htmlFor="r-ten">Họ tên</label><input id="r-ten" name="ten" className="input" autoComplete="name" {...inv('ten')} />{err('ten')}</div>
        <div className="field"><label htmlFor="r-sdt">Số điện thoại</label><input id="r-sdt" name="sdt" className="input" inputMode="tel" autoComplete="tel" {...inv('sdt')} />{err('sdt')}</div>
        <div className="field"><label htmlFor="r-so">Số hũ (1–10)</label><input id="r-so" name="so_hu" type="number" min={1} max={10} defaultValue={1} className="input" {...inv('so_hu')} />{err('so_hu')}</div>
        <div className="field">
          <label htmlFor="r-cach">Cách gửi</label>
          <select id="r-cach" name="cach_gui" className="select" defaultValue="" {...inv('cach_gui')}>
            <option value="" disabled>Chọn cách gửi</option>
            <option value="buu_cuc">Gửi qua bưu cục</option>
            <option value="mang_toi">Mang tới điểm nhận ở TP.HCM</option>
            <option value="kem_don_sau">Gửi kèm khi nhận đơn sau</option>
          </select>{err('cach_gui')}
        </div>
      </div>
      <div className="field"><label htmlFor="r-anh">Ảnh hũ (không bắt buộc)</label><input id="r-anh" name="anh" type="file" accept="image/jpeg,image/png,image/webp" {...inv('anh')} />{err('anh')}</div>
      <div className="field"><label htmlFor="r-gc">Ghi chú</label><textarea id="r-gc" name="ghi_chu" className="textarea" rows={3} maxLength={300} /></div>
      {msg && <div className="notice error" role="alert">{msg}</div>}
      <div><button className="btn" disabled={state === 'sending'}>{state === 'sending' ? <><span className="spinner" /> Đang xử lý…</> : 'Gửi đăng ký'}</button></div>
    </form>
  );
}
