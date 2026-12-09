'use client';
// Trang quản trị (§4.10, Phụ lục D.8, I). Một trang, nhiều thẻ; mọi dữ liệu lấy qua /api/admin/*.
import { useCallback, useEffect, useState } from 'react';
import { DAILY_JAR_CAP, MENU_BY_CODE, type MenuCode } from '@/lib/catalog';
import { addDays, formatVnd, fmtDate, fmtDateTime, fmtDayMonth, vnDate } from '@/lib/domain/format';
import { ORDER_LABEL, PAY_LABEL, type OrderStatus, type PayStatus } from '@/lib/domain/status';
import JarArt, { variantOf } from '@/components/JarArt';
import { optionsText } from '@/lib/domain/pricing';

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

async function call<T = Json>(url: string, method = 'GET', body?: unknown): Promise<{ ok: true; data: T } | { ok: false; message: string }> {
  try {
    const r = await fetch(url, {
      method, cache: 'no-store',
      ...(body !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
    });
    if (r.status === 401) { location.href = '/admin/login'; return { ok: false, message: 'Phiên đăng nhập đã hết.' }; }
    const j = r.status === 204 ? null : await r.json().catch(() => null);
    return r.ok ? { ok: true, data: j as T } : { ok: false, message: j?.error?.message ?? 'Có lỗi xảy ra.' };
  } catch {
    return { ok: false, message: 'Lỗi mạng. Thử lại.' };
  }
}

function useLoad<T = Json>(url: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const reload = useCallback(async () => {
    if (!url) return;
    const r = await call<T>(url);
    if (r.ok) { setData(r.data); setError(''); } else setError(r.message);
  }, [url]);
  useEffect(() => { reload(); }, [reload]);
  return { data, error, reload };
}

const payBadge = (s: PayStatus) => (
  <span className={`badge ${s === 'CHO_DOI_SOAT' ? 'badge-warn' : s === 'DA_THANH_TOAN' || s === 'DA_THU' ? 'badge-ok' : s === 'HET_HAN' ? 'badge-out' : ''}`}>{PAY_LABEL[s]}</span>
);
const orderBadge = (s: OrderStatus) => <span className={`badge ${s === 'DA_HUY' ? 'badge-out' : ''}`}>{ORDER_LABEL[s]}</span>;
const slots = (o: string[] | null) => o?.map((c, i) => `Ô ${i + 1}: ${MENU_BY_CODE[c as MenuCode]?.tenNgan ?? c}`).join(' · ');

// ---------- Tổng quan ----------
function Summary({ go }: { go: (tab: Tab, filter?: string) => void }) {
  const { data: s, error } = useLoad('/api/admin/summary');
  if (error) return <div className="notice error">{error}</div>;
  if (!s) return <span className="spinner" />;
  const max = Math.max(DAILY_JAR_CAP, ...s.hu_7_ngay.map((d: Json) => d.so_hu));
  // Đủ 7 ngày, ngày chưa có đơn hiện 0
  const today = vnDate(new Date());
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i)).map((ngay) => s.hu_7_ngay.find((d: Json) => d.ngay === ngay) ?? { ngay, so_hu: 0, co_macaron: false });
  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="stats">
        <button className="stat" onClick={() => go('don')}><span className="small muted">Đơn mới hôm nay</span><strong>{s.don_moi_hom_nay}</strong></button>
        <button className={`stat ${s.cho_doi_soat ? 'warn' : ''}`} onClick={() => go('don', 'CHO_DOI_SOAT')}><span className="small muted">Chờ đối soát</span><strong>{s.cho_doi_soat}</strong></button>
        <div className="stat"><span className="small muted">Doanh thu đã thu</span><strong>{formatVnd(s.doanh_thu)}</strong></div>
        <div className="stat"><span className="small muted">Hũ Giáng Sinh còn</span><strong>{s.giang_sinh.con}/{s.giang_sinh.gioi_han}</strong></div>
        <div className="stat"><span className="small muted">Hũ tái sử dụng còn</span><strong>{s.tai_su_dung.con}</strong></div>
      </div>
      <section>
        <h2 style={{ fontSize: 22 }}>Số hũ cần xếp 7 ngày tới (theo ngày muốn nhận, tối đa {DAILY_JAR_CAP}/ngày)</h2>
        {s.hu_7_ngay.length ? (
          <div className="bars" style={{ marginBottom: 32 }} aria-label="Biểu đồ số hũ theo ngày">
            {week.map((d: Json) => (
              <div key={d.ngay} style={{ height: `${(d.so_hu / max) * 100}%`, background: d.so_hu >= DAILY_JAR_CAP ? 'var(--red)' : undefined }} title={`${d.so_hu} hũ`}>
                <span>{fmtDayMonth(d.ngay)} · {d.so_hu}{d.co_macaron ? ' · M' : ''}</span>
              </div>
            ))}
          </div>
        ) : <p className="muted">Chưa có đơn chọn ngày nhận trong 7 ngày tới.</p>}
      </section>
      <section>
        <h2 style={{ fontSize: 22 }}>Góp ý sau AR (điểm trung bình 1–5)</h2>
        <div className="table-wrap"><table>
          <thead><tr><th>Thiết bị</th><th>Số phiếu</th><th>Hữu ích</th><th>Tự tin mua</th><th>Dễ dùng</th></tr></thead>
          <tbody>
            {s.gop_y_ar.length ? s.gop_y_ar.map((f: Json) => (
              <tr key={f.thiet_bi}><td>{f.thiet_bi}</td><td>{f.n}</td><td>{f.huu_ich}</td><td>{f.tu_tin}</td><td>{f.de_dung}</td></tr>
            )) : <tr><td colSpan={5} className="muted">Chưa có phiếu.</td></tr>}
          </tbody>
        </table></div>
      </section>
    </div>
  );
}

// ---------- Đơn hàng ----------
const FILTERS: [string, string][] = [['', 'Tất cả'], ['CHO_DOI_SOAT', 'Chờ đối soát'], ['CHO_THANH_TOAN', 'Chờ chuyển khoản'], ['CHUA_THU', 'COD chưa thu']];

function Orders({ initial }: { initial: string }) {
  const [tt, setTt] = useState(initial);
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const qs = new URLSearchParams({ ...(tt && { tt }), ...(search && { q: search }) }).toString();
  const { data, error, reload } = useLoad<Json[]>(`/api/admin/orders?${qs}`);
  if (open) return <OrderDetail ma={open} onBack={() => { setOpen(null); reload(); }} />;
  return (
    <div className="stack">
      <div className="row between">
        <div className="chips">{FILTERS.map(([v, l]) => <button key={v} className="chip" aria-pressed={tt === v} onClick={() => setTt(v)}>{l}</button>)}</div>
        <form className="row" onSubmit={(e) => { e.preventDefault(); setSearch(q.trim()); }}>
          <input className="input" style={{ width: 240 }} placeholder="Mã đơn, tên, số điện thoại" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm đơn" />
          <button className="btn btn-ghost">Tìm</button>
        </form>
      </div>
      {error && <div className="notice error">{error}</div>}
      <div className="table-wrap"><table>
        <thead><tr><th>Mã đơn</th><th>Đặt lúc</th><th>Khách</th><th>Tỉnh</th><th>Ngày nhận</th><th>Hũ</th><th>Tổng</th><th>Thanh toán</th><th>Đơn</th></tr></thead>
        <tbody>
          {data?.map((o) => (
            <tr key={o.ma_don} className="click" tabIndex={0} onClick={() => setOpen(o.ma_don)} onKeyDown={(e) => e.key === 'Enter' && setOpen(o.ma_don)}>
              <td><strong>{o.ma_don}</strong>{o.la_don_thu_nghiem && <> <span className="badge">thử</span></>}{o.co_macaron && <> <span className="badge badge-warn">M</span></>}</td>
              <td>{fmtDateTime(o.tao_luc)}</td>
              <td>{o.ten}<br /><span className="small muted">{o.sdt}</span></td>
              <td>{o.tinh}</td>
              <td>{o.ngay_muon_nhan ? fmtDate(o.ngay_muon_nhan) : '—'}</td>
              <td>{o.so_hu}</td>
              <td>{formatVnd(o.tong)}<br /><span className="small muted">{o.phuong_thuc === 'qr' ? 'QR' : 'COD'}</span></td>
              <td>{payBadge(o.trang_thai_tt)}</td>
              <td>{orderBadge(o.trang_thai_don)}</td>
            </tr>
          ))}
          {data && !data.length && <tr><td colSpan={9} className="muted">Không có đơn.</td></tr>}
        </tbody>
      </table></div>
      {!data && !error && <span className="spinner" />}
    </div>
  );
}

function OrderDetail({ ma, onBack }: { ma: string; onBack: () => void }) {
  const { data: o, error, reload } = useLoad(`/api/admin/orders/${ma}`);
  const [note, setNote] = useState('');
  const [vanDon, setVanDon] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  async function act(hanh_dong: string, label: string) {
    if (hanh_dong === 'huy' && !note.trim()) { setMsg('Ghi lý do hủy vào ô ghi chú trước.'); return; }
    if (hanh_dong === 'giao' && !vanDon.trim()) { setMsg('Nhập mã vận đơn Viettel Post trước.'); return; }
    if (!confirm(`${label} cho đơn ${ma}?`)) return;
    setBusy(true); setMsg('');
    const r = await call(`/api/admin/orders/${ma}`, 'PATCH', { hanh_dong, ghi_chu: note.trim() || undefined, ma_van_don: vanDon.trim() || undefined });
    setBusy(false);
    if (r.ok) { setNote(''); reload(); } else setMsg(r.message);
  }
  if (error) return <div className="stack"><button className="btn-text" onClick={onBack}>← Danh sách đơn</button><div className="notice error">{error}</div></div>;
  if (!o) return <span className="spinner" />;
  return (
    <div className="stack" style={{ gap: 20 }}>
      <button className="btn-text" style={{ alignSelf: 'flex-start' }} onClick={onBack}>← Danh sách đơn</button>
      <div className="row between">
        <h2 style={{ margin: 0 }}>{o.ma_don} {o.la_don_thu_nghiem && <span className="badge">Đơn thử nghiệm</span>}</h2>
        <div className="row">{payBadge(o.trang_thai_tt)} {orderBadge(o.trang_thai_don)}</div>
      </div>
      <div className="checkout" style={{ paddingTop: 0 }}>
        <section className="card stack">
          <h3 style={{ margin: 0 }}>Món cần xếp</h3>
          {o.items.map((it: Json, i: number) => (
            <div key={i} className="line-item" style={{ gridTemplateColumns: '120px 1fr' }}>
              <div className="thumb" style={{ width: 120, height: 150 }}><JarArt variant={variantOf(it.sku, it.cau_hinh)} className="media-fill" /></div>
              <div>
                <strong>{it.ten}</strong> × {it.so_luong}
                {it.cau_hinh && <div className="small">{slots(it.cau_hinh)} <span className="muted">(Ô 1 ở đáy)</span></div>}
                {optionsText(it.tuy_chon).map((t) => <div key={t} className="small">{t}</div>)}
                {it.tuy_chon?.loi && <div className="small card-msg">Lời nhắn viết lên thiệp: “{it.tuy_chon.loi}”</div>}
                <div className="small muted">{it.sku} · {formatVnd(it.don_gia)}</div>
              </div>
            </div>
          ))}
          <div className="totals">
            <div><span>Tạm tính</span><span>{formatVnd(o.tam_tinh)}</span></div>
            {o.giam_gia > 0 && <div><span>Giảm ({o.ma_giam_gia})</span><span>−{formatVnd(o.giam_gia)}</span></div>}
            <div><span>Phí giao</span><span>{formatVnd(o.phi_giao)}</span></div>
            <div className="grand"><span>Tổng ({o.phuong_thuc === 'qr' ? 'QR' : 'COD'})</span><span>{formatVnd(o.tong)}</span></div>
          </div>
        </section>
        <aside className="card stack small">
          <div><span className="muted">Người đặt</span><br />{o.ten} · <a href={`tel:${o.sdt}`}>{o.sdt}</a>{o.email && <><br />{o.email}</>}</div>
          {o.giao_cho === 'nguoi_nhan' && <div><span className="muted">Giao thẳng cho</span><br />{o.ten_nguoi_nhan} · <a href={`tel:${o.sdt_nguoi_nhan}`}>{o.sdt_nguoi_nhan}</a></div>}
          <div><span className="muted">Địa chỉ</span><br />{o.xoa_ca_nhan_luc ? '(đã xóa sau 30 ngày)' : `${o.so_nha_duong}, ${o.phuong_xa}, ${o.tinh}`}</div>
          <div><span className="muted">Ngày muốn nhận</span><br />{o.ngay_muon_nhan ? fmtDate(o.ngay_muon_nhan) : 'Không chọn'}</div>
          {o.ghi_chu && <div><span className="muted">Ghi chú của khách</span><br />{o.ghi_chu}</div>}
          {o.ma_van_don && <div><span className="muted">Mã vận đơn</span><br />{o.ma_van_don}</div>}
          <div><span className="muted">Nguồn</span><br />{o.nguon ?? '—'}{o.da_xem_ar ? ' · đã xem AR' : ''}</div>
          {o.het_han_luc && o.trang_thai_tt === 'CHO_THANH_TOAN' && <div><span className="muted">Hết hạn giữ đơn</span><br />{fmtDateTime(o.het_han_luc)}</div>}
        </aside>
      </div>

      <section className="card stack">
        <h3 style={{ margin: 0 }}>Thao tác</h3>
        {o.hanh_dong.some((a: Json) => a.ma === 'giao') && (
          <div className="field"><label htmlFor="vd">Mã vận đơn Viettel Post (bắt buộc khi giao)</label><input id="vd" className="input" value={vanDon} onChange={(e) => setVanDon(e.target.value)} /></div>
        )}
        <div className="field"><label htmlFor="gc">Ghi chú nội bộ / lý do hủy</label><textarea id="gc" className="textarea" rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></div>
        <div className="row">
          {o.hanh_dong.map((a: Json) => (
            <button key={a.ma} className={`btn btn-sm ${a.ma === 'huy' || a.ma === 'chua_nhan_tien' ? 'btn-ghost' : ''}`} disabled={busy} onClick={() => act(a.ma, a.nhan)}>{a.nhan}</button>
          ))}
          <button className="btn btn-ghost btn-sm" disabled={busy || !note.trim()} onClick={() => act('ghi_chu', 'Thêm ghi chú')}>Thêm ghi chú</button>
          <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => act('danh_dau_thu_nghiem', o.la_don_thu_nghiem ? 'Bỏ đánh dấu thử nghiệm' : 'Đánh dấu đơn thử nghiệm')}>
            {o.la_don_thu_nghiem ? 'Bỏ đánh dấu thử nghiệm' : 'Đánh dấu thử nghiệm'}
          </button>
        </div>
        {o.trang_thai_tt === 'CHO_DOI_SOAT' && <p className="small muted" style={{ margin: 0 }}>Mở app ngân hàng, tìm giao dịch có nội dung <strong>{o.ma_don}</strong> và số tiền <strong>{formatVnd(o.tong)}</strong>.</p>}
        {msg && <div className="notice error" role="alert">{msg}</div>}
      </section>

      <section>
        <h3>Lịch sử</h3>
        <ol className="timeline">
          {o.lich_su.map((h: Json, i: number) => (
            <li key={i} className="done"><span className="small">{fmtDateTime(h.luc)} · {h.nguoi}{h.sang && ` · ${h.tu ?? ''} → ${h.sang}`}{h.ghi_chu && ` · ${h.ghi_chu}`}</span></li>
          ))}
        </ol>
      </section>
    </div>
  );
}

// ---------- Lịch xếp hũ ----------
function Calendar() {
  const { data, error } = useLoad('/api/admin/lich');
  if (error) return <div className="notice error">{error}</div>;
  if (!data) return <span className="spinner" />;
  const days: Record<string, Json[]> = {};
  for (const o of data.orders) (days[o.ngay] ??= []).push(o);
  const keys = Object.keys(days).sort();
  return (
    <div className="stack">
      <p className="muted" style={{ margin: 0 }}>Đơn có ngày muốn nhận từ {fmtDate(data.tu)} đến {fmtDate(data.den)} (không gồm đơn hủy, hết hạn). Đơn không chọn ngày không hiện ở đây.</p>
      {!keys.length && <p>Chưa có đơn nào.</p>}
      {keys.map((d) => {
        const total = days[d].reduce((s, o) => s + o.so_hu, 0);
        return (
          <section key={d} className="card stack" style={{ gap: 8 }}>
            <div className="row between">
              <h3 style={{ margin: 0 }}>{fmtDate(d)}</h3>
              <span className={`badge ${total >= DAILY_JAR_CAP ? 'badge-out' : ''}`}>{total}/{DAILY_JAR_CAP} hũ</span>
            </div>
            <div className="small"><span className="muted">Cần chuẩn bị:</span> {Object.entries(data.portions[d] ?? {}).map(([k, n]) => `${k} × ${n}`).join(' · ') || '—'}</div>
            <div className="table-wrap"><table>
              <tbody>
                {days[d].map((o) => (
                  <tr key={o.ma_don}><td>{o.ma_don}</td><td>{o.ten}</td><td>{o.so_hu} hũ{o.co_macaron ? ' · macaron' : ''}</td><td>{payBadge(o.trang_thai_tt)} {orderBadge(o.trang_thai_don)}</td></tr>
                ))}
              </tbody>
            </table></div>
          </section>
        );
      })}
    </div>
  );
}

// ---------- Gửi lại hũ ----------
const RETURN_LABEL: Record<string, string> = { MOI: 'Mới', DA_NHAN: 'Đã nhận hũ', DAT: 'Đạt', KHONG_DAT: 'Không đạt' };
const SEND_LABEL: Record<string, string> = { buu_cuc: 'Bưu cục', mang_toi: 'Mang tới', kem_don_sau: 'Kèm đơn sau' };

function Returns() {
  const { data, error, reload } = useLoad('/api/admin/returns');
  const [msg, setMsg] = useState('');
  async function act(id: string, hanh_dong: string, max: number) {
    let so_hu_dat: number | undefined;
    if (hanh_dong === 'dat') {
      const v = prompt(`Số hũ đạt (1–${max}):`, String(max));
      if (!v) return;
      so_hu_dat = Number(v);
    } else if (!confirm('Xác nhận thao tác?')) return;
    const r = await call<{ codes: string[] }>(`/api/admin/returns/${id}`, 'PATCH', { hanh_dong, so_hu_dat });
    if (r.ok) { setMsg(r.data.codes.length ? `Đã tạo voucher: ${r.data.codes.join(', ')}. Nhắn mã cho khách qua số điện thoại.` : ''); reload(); }
    else setMsg(r.message);
  }
  if (error) return <div className="notice error">{error}</div>;
  if (!data) return <span className="spinner" />;
  return (
    <div className="stack">
      <p className="muted" style={{ margin: 0 }}>Hũ tái sử dụng đang bán được: <strong>{data.stock.con}</strong>. Mỗi hũ đạt tạo 1 voucher 20.000đ (đơn từ 99.000đ, hạn 60 ngày).</p>
      {msg && <div className="notice ok" role="status">{msg}</div>}
      <div className="table-wrap"><table>
        <thead><tr><th>Ngày</th><th>Khách</th><th>Số hũ</th><th>Cách gửi</th><th>Ảnh</th><th>Trạng thái</th><th>Voucher</th><th /></tr></thead>
        <tbody>
          {data.rows.map((r: Json) => (
            <tr key={r.id}>
              <td>{fmtDateTime(r.tao_luc)}</td>
              <td>{r.ten}<br /><span className="small muted">{r.sdt}</span>{r.ghi_chu && <><br /><span className="small">{r.ghi_chu}</span></>}</td>
              <td>{r.so_hu}{r.trang_thai === 'DAT' ? ` (đạt ${r.so_hu_dat})` : ''}</td>
              <td>{SEND_LABEL[r.cach_gui] ?? r.cach_gui}</td>
              <td>{r.co_anh ? <a href={`/api/admin/returns/${r.id}/anh`} target="_blank" rel="noopener noreferrer">Xem</a> : '—'}</td>
              <td>{RETURN_LABEL[r.trang_thai] ?? r.trang_thai}</td>
              <td className="small">{r.vouchers.join(', ') || '—'}</td>
              <td>
                <div className="row" style={{ gap: 6 }}>
                  {r.trang_thai === 'MOI' && <button className="btn btn-ghost btn-sm" onClick={() => act(r.id, 'da_nhan', r.so_hu)}>Đã nhận</button>}
                  {(r.trang_thai === 'MOI' || r.trang_thai === 'DA_NHAN') && <>
                    <button className="btn btn-sm" onClick={() => act(r.id, 'dat', r.so_hu)}>Đạt</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => act(r.id, 'khong_dat', r.so_hu)}>Không đạt</button>
                  </>}
                </div>
              </td>
            </tr>
          ))}
          {!data.rows.length && <tr><td colSpan={8} className="muted">Chưa có yêu cầu.</td></tr>}
        </tbody>
      </table></div>
    </div>
  );
}

// ---------- Mã giảm giá ----------
function Vouchers() {
  const { data, error, reload } = useLoad<Json[]>('/api/admin/vouchers');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const r = await call('/api/admin/vouchers', 'POST', f);
    if (r.ok) { setMsg({ ok: true, text: `Đã tạo mã ${r.data.ma}.` }); (e.target as HTMLFormElement).reset(); reload(); }
    else setMsg({ ok: false, text: r.message });
  }
  return (
    <div className="stack" style={{ gap: 24 }}>
      <form className="card stack" onSubmit={create}>
        <h3 style={{ margin: 0 }}>Tạo mã khuyến mãi</h3>
        <div className="form-grid two">
          <div className="field"><label htmlFor="v-ma">Mã</label><input id="v-ma" name="ma" className="input" required placeholder="VD: NOEL2026" /></div>
          <div className="field"><label htmlFor="v-kieu">Kiểu</label><select id="v-kieu" name="kieu" className="select"><option value="tien">Giảm tiền</option><option value="phan_tram">Giảm %</option></select></div>
          <div className="field"><label htmlFor="v-gt">Giá trị (đồng hoặc %)</label><input id="v-gt" name="gia_tri" type="number" min={1} className="input" required /></div>
          <div className="field"><label htmlFor="v-max">Giảm tối đa (với %, không bắt buộc)</label><input id="v-max" name="giam_toi_da" type="number" min={0} className="input" /></div>
          <div className="field"><label htmlFor="v-min">Đơn tối thiểu</label><input id="v-min" name="don_toi_thieu" type="number" min={0} defaultValue={0} className="input" /></div>
          <div className="field"><label htmlFor="v-sl">Số lần dùng tối đa</label><input id="v-sl" name="so_lan_toi_da" type="number" min={1} defaultValue={1} className="input" /></div>
          <div className="field"><label htmlFor="v-hh">Hết hạn (không bắt buộc)</label><input id="v-hh" name="het_han" type="date" className="input" /></div>
        </div>
        {msg && <div className={`notice ${msg.ok ? 'ok' : 'error'}`}>{msg.text}</div>}
        <div><button className="btn">Tạo mã</button></div>
      </form>
      {error && <div className="notice error">{error}</div>}
      <div className="table-wrap"><table>
        <thead><tr><th>Mã</th><th>Nguồn</th><th>Giảm</th><th>Đơn từ</th><th>Đã dùng</th><th>Hết hạn</th></tr></thead>
        <tbody>
          {data?.map((v) => (
            <tr key={v.ma}>
              <td><strong>{v.ma}</strong></td><td>{v.nguon}</td>
              <td>{v.kieu === 'phan_tram' ? `${v.gia_tri}%${v.giam_toi_da ? ` (tối đa ${formatVnd(v.giam_toi_da)})` : ''}` : formatVnd(v.gia_tri)}</td>
              <td>{formatVnd(v.don_toi_thieu)}</td><td>{v.da_dung}/{v.so_lan_toi_da}</td>
              <td>{v.het_han ? fmtDateTime(v.het_han) : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </div>
  );
}

// ---------- Xuất dữ liệu ----------
const CSV: [string, string][] = [
  ['orders', 'Đơn hàng'], ['order_items', 'Món trong đơn'], ['feedback', 'Góp ý AR'],
  ['events', 'Sự kiện đo lường'], ['returns', 'Gửi lại hũ'], ['vouchers', 'Mã giảm giá'],
];
function Export() {
  return (
    <div className="stack">
      <p className="muted" style={{ margin: 0 }}>File CSV (mở bằng Excel/Google Sheets) phục vụ báo cáo. Không có tên, số điện thoại, địa chỉ khách.</p>
      <div className="row">{CSV.map(([k, l]) => <a key={k} className="btn btn-ghost" href={`/api/admin/csv?loai=${k}`} download>{l}</a>)}</div>
    </div>
  );
}

type Tab = 'tong' | 'don' | 'lich' | 'gui' | 'voucher' | 'csv';
const TABS: [Tab, string][] = [['tong', 'Tổng quan'], ['don', 'Đơn hàng'], ['lich', 'Lịch xếp hũ'], ['gui', 'Gửi lại hũ'], ['voucher', 'Mã giảm giá'], ['csv', 'Xuất dữ liệu']];

export default function AdminApp() {
  const [tab, setTab] = useState<Tab>('tong');
  const [filter, setFilter] = useState('');
  const go = (t: Tab, f = '') => { setFilter(f); setTab(t); };
  const logout = async () => { await call('/api/admin/logout', 'POST', {}); location.href = '/admin/login'; };
  return (
    <div className="stack">
      <div className="row between">
        <a href="/" className="brand" style={{ fontSize: 18 }}>Hũ Thương</a>
        <button className="btn btn-ghost btn-sm" onClick={logout}>Đăng xuất</button>
      </div>
      <nav className="tabs" aria-label="Quản trị">
        {TABS.map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => go(k)}>{l}</button>)}
      </nav>
      {tab === 'tong' && <Summary go={go} />}
      {tab === 'don' && <Orders key={filter} initial={filter} />}
      {tab === 'lich' && <Calendar />}
      {tab === 'gui' && <Returns />}
      {tab === 'voucher' && <Vouchers />}
      {tab === 'csv' && <Export />}
    </div>
  );
}
