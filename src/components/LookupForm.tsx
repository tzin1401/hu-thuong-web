'use client';
import { useState } from 'react';
import type { OrderView as Order } from '@/lib/server/orders';
import { api } from '@/lib/client/api';
import { OrderBody } from './OrderView';

export default function LookupForm() {
  const [o, setO] = useState<Order | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true); setMsg('');
    const r = await api<Order>('/api/orders/tra-cuu', { ma_don: form.get('ma_don'), sdt: form.get('sdt') });
    setBusy(false);
    if (r.ok) setO(r.data); else { setO(null); setMsg(r.error.message); }
  }
  return (
    <div className="stack" style={{ gap: 32 }}>
      <form className="card form-grid two" onSubmit={submit} style={{ alignItems: 'end' }}>
        <div className="field"><label htmlFor="ma_don">Mã đơn</label><input id="ma_don" name="ma_don" className="input" required autoCapitalize="characters" placeholder="HT…" /></div>
        <div className="field"><label htmlFor="sdt">Số điện thoại đặt hàng</label><input id="sdt" name="sdt" className="input" required inputMode="tel" /></div>
        <div><button className="btn" disabled={busy}>{busy ? <><span className="spinner" /> Đang tìm…</> : 'Tra cứu'}</button></div>
      </form>
      {msg && <div className="notice error" role="alert">{msg}</div>}
      {o && <OrderBody o={o} />}
    </div>
  );
}
