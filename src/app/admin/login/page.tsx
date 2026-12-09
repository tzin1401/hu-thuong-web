'use client';
import { useState } from 'react';
import { api } from '@/lib/client/api';

export default function AdminLogin() {
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setMsg('');
    const r = await api('/api/admin/login', { mat_khau: new FormData(e.currentTarget).get('mat_khau') });
    setBusy(false);
    if (r.ok) location.href = '/admin';
    else setMsg(r.error.message);
  }
  return (
    <form className="card stack" onSubmit={submit} style={{ maxWidth: 380, margin: '80px auto' }}>
      <h1 style={{ fontSize: 32, margin: 0 }}>Quản trị Hũ Thương</h1>
      <div className="field">
        <label htmlFor="mk">Mật khẩu</label>
        <input id="mk" name="mat_khau" type="password" className="input" autoComplete="current-password" required autoFocus />
      </div>
      {msg && <div className="notice error" role="alert">{msg}</div>}
      <button className="btn" disabled={busy}>{busy ? 'Đang kiểm tra…' : 'Đăng nhập'}</button>
    </form>
  );
}
