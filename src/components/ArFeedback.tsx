'use client';
import { useState } from 'react';
import Modal from './Modal';
import { api } from '@/lib/client/api';
import { device, session, track } from '@/lib/client/track';
import { sessionFlag, showToast } from '@/lib/client/store';

const QUESTIONS = [
  ['diem_huu_ich', 'Xem thử giúp bạn hình dung kích thước và món quà tốt hơn không?'],
  ['diem_tu_tin', 'Bạn tự tin đặt mua hơn không?'],
  ['diem_de_dung', 'Dùng AR có dễ không?'],
] as const;

// Gọi trước khi mở phiếu: chỉ hiện 1 lần mỗi phiên, và chỉ khi khách đã mở AR (§4.3.8)
export const shouldAskFeedback = () => sessionFlag('ar') && !sessionFlag('hoi_gop_y');

// Phiếu góp ý sau AR, không thu thông tin cá nhân
export default function ArFeedback({ cauHinh, onClose }: { cauHinh: string[] | null; onClose: () => void }) {
  const [v, setV] = useState<Record<string, number>>({});
  const [gopY, setGopY] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const close = () => { sessionFlag('hoi_gop_y', true); onClose(); };
  async function send() {
    if (QUESTIONS.some(([k]) => !v[k])) { setErr('Vui lòng chấm điểm cả 3 câu.'); return; }
    setBusy(true);
    const r = await api('/api/feedback', { ...v, gop_y: gopY.trim() || undefined, thiet_bi: device(), cau_hinh: cauHinh, phien: session(), da_xem_ar: true });
    setBusy(false);
    if (!r.ok) { setErr(r.error.message); return; }
    track('ar_feedback', { ...v });
    showToast('Cảm ơn bạn đã góp ý!');
    close();
  }
  return (
    <Modal title="Bạn thấy xem thử thế nào?" onClose={close}>
      <div className="stack">
        {QUESTIONS.map(([k, q], i) => (
          <fieldset key={k} style={{ border: 0, padding: 0, margin: 0 }}>
            <legend style={{ marginBottom: 6 }}>{i + 1}. {q}</legend>
            <div className="seg" role="radiogroup" aria-label={q}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={v[k] === n} aria-pressed={v[k] === n}
                  onClick={() => { setV((p) => ({ ...p, [k]: n })); setErr(''); }}>{n}</button>
              ))}
            </div>
          </fieldset>
        ))}
        <div className="small muted">1 = không hề, 5 = rất nhiều</div>
        <div className="field">
          <label htmlFor="gop-y">4. Có gì khó hoặc chưa giống thật? (không bắt buộc)</label>
          <textarea id="gop-y" className="textarea" rows={3} maxLength={1000} value={gopY} onChange={(e) => setGopY(e.target.value)} />
        </div>
        {err && <div className="notice error" role="alert">{err}</div>}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-text" onClick={close}>Bỏ qua</button>
          <button type="button" className="btn" onClick={send} disabled={busy}>Gửi góp ý</button>
        </div>
      </div>
    </Modal>
  );
}
