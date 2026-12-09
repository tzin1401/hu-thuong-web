'use client';
// Trang Tự ghép hũ (§4.3): 3 ô, menu, ngân sách, so sánh bộ có sẵn, 3D/AR, sửa từ giỏ.
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { BUDGETS, BUDGET_SUGGESTIONS, CUSTOM_SKU, MENU, MENU_BY_CODE, type MenuCode } from '@/lib/catalog';
import { configName, configPrice, configSku, modelFile, normalizeConfig, presetFor } from '@/lib/domain/pricing';
import { formatVnd } from '@/lib/domain/format';
import { addItem, cartItems, openDrawer, removeItem, sessionFlag, updateConfig } from '@/lib/client/store';
import { track } from '@/lib/client/track';
import JarViewer from './JarViewer';
import ArFeedback, { shouldAskFeedback } from './ArFeedback';

const EMPTY: MenuCode = 'do-rieng';
const FOODS = MENU.filter((m) => m.ma !== EMPTY);
const SLOT_LABEL = ['Ô 1 (đáy)', 'Ô 2', 'Ô 3 (trên cùng)'];

export default function Studio() {
  const router = useRouter();
  const params = useSearchParams();
  const [o, setO] = useState<MenuCode[]>(() => normalizeConfig(params.get('o')?.split(',')) ?? [EMPTY, EMPTY, EMPTY]);
  const [mode, setMode] = useState<'khi-tang' | 'chau-cay'>(params.get('che-do') === 'chau-cay' ? 'chau-cay' : 'khi-tang');
  const [active, setActive] = useState<number | null>(null);
  const [budget, setBudget] = useState<number | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [ask, setAsk] = useState(false);

  // Mở từ nút "Sửa" trong giỏ: chỉ nhận khi món đó còn trong giỏ
  useEffect(() => {
    const id = params.get('sua');
    setEditId(id && cartItems().some((i) => i.id === id && i.sku === CUSTOM_SKU) ? id : null);
    track('studio_start', { cau_hinh: o });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Lưu cấu hình vào đường dẫn để gửi link / quét QR mở đúng hũ (§4.3.2)
  useEffect(() => {
    // Giữ dấu phẩy dễ đọc trong link (?o=cookie,macaron,do-rieng), không mã hóa thành %2C
    const sua = new URLSearchParams(location.search).get('sua');
    const q = `?o=${o.join(',')}${mode === 'chau-cay' ? '&che-do=chau-cay' : ''}${sua ? `&sua=${encodeURIComponent(sua)}` : ''}`;
    history.replaceState(history.state, '', location.pathname + q);
  }, [o, mode]);

  const price = configPrice(o);
  const empties = o.filter((c) => c === EMPTY).length;
  const hasFood = empties < 3;
  const preset = presetFor(o);
  const target = active ?? o.indexOf(EMPTY);

  const change = useCallback((next: MenuCode[]) => {
    const n = normalizeConfig(next)!;
    setO(n);
    setActive(null);
    track('studio_change', { cau_hinh: n, gia: configPrice(n) });
  }, []);

  const put = (code: MenuCode) => {
    if (target < 0) return;
    const next = [...o]; next[target] = code; change(next);
  };
  const priceWith = (code: MenuCode) => {
    if (target < 0) return null;
    const next = [...o]; next[target] = code; return configPrice(next);
  };

  const onArExit = useCallback(() => { if (shouldAskFeedback()) setAsk(true); }, []);

  function addToCart() {
    if (editId) {
      updateConfig(editId, o);
      router.push('/gio-hang');
      return;
    }
    addItem(CUSTOM_SKU, o);
    track('add_to_cart', { sku: configSku(o), gia: price, tu: 'tu-ghep', cau_hinh: o, da_xem_ar: sessionFlag('ar') });
    if (shouldAskFeedback()) setAsk(true); else openDrawer();
  }

  function choosePreset() {
    if (!preset) return;
    if (editId) removeItem(editId);
    addItem(preset.sku);
    track('add_to_cart', { sku: preset.sku, gia: preset.gia, tu: 'tu-ghep', da_xem_ar: sessionFlag('ar') });
    openDrawer();
  }

  const suggestions = useMemo(() => (budget ? BUDGET_SUGGESTIONS.filter((s) => s.mucNganSach === budget) : []), [budget]);
  const src = mode === 'chau-cay' ? '/models/hu_chau-cay.glb' : `/models/${modelFile(o)}`;
  const alt = mode === 'chau-cay' ? 'Mô hình 3D hũ đã thành chậu cây'
    : `Mô hình 3D hũ tự ghép: ${o.map((c) => MENU_BY_CODE[c].tenNgan.toLowerCase()).join(', ')}`;

  return (
    <div className="container" style={{ paddingTop: 24 }}>
      <h1 style={{ marginBottom: 4 }}>Tự ghép hũ</h1>
      <p className="muted" style={{ marginTop: 0 }}>Hũ có 3 ô. Mỗi ô chứa khoảng 1/3 hũ. Chọn món cho từng ô, hoặc để trống cho đồ riêng của bạn.</p>
      <div className="studio">
        <JarViewer
          src={src}
          alt={alt}
          cauHinh={o}
          onArExit={onArExit}
          extraToolbar={
            <div className="seg" role="group" aria-label="Chế độ xem">
              <button aria-pressed={mode === 'khi-tang'} onClick={() => setMode('khi-tang')}>Khi tặng</button>
              <button aria-pressed={mode === 'chau-cay'} onClick={() => setMode('chau-cay')}>Thành chậu cây</button>
            </div>
          }
        />

        <div className="stack" style={{ gap: 20 }}>
          <section aria-labelledby="o-title" className="stack" style={{ gap: 8 }}>
            <h2 id="o-title" style={{ fontSize: 22, margin: 0 }}>3 ô của hũ</h2>
            <div className="slots">
              {[...o].reverse().map((code, ri) => {
                const i = 2 - ri; // hiện ô trên cùng ở trên, giống hũ thật
                const m = MENU_BY_CODE[code];
                return (
                  <div key={i} className={`slot ${active === i ? 'active' : ''}`}>
                    <span className="swatch" style={{ background: code === EMPTY ? 'repeating-linear-gradient(45deg,#fff,#fff 4px,#eee 4px,#eee 8px)' : m.mau }} aria-hidden />
                    <button className="btn-text" style={{ textAlign: 'left', textDecoration: 'none', color: 'inherit' }}
                      aria-pressed={active === i} onClick={() => setActive(active === i ? null : i)}>
                      <span className="small muted">{SLOT_LABEL[i]}</span><br />
                      {code === EMPTY ? <span>Ô trống – để bạn tự bỏ thư tay, ảnh, vé kỷ niệm</span> : <strong>{m.tenNgan}</strong>}
                    </button>
                    {code !== EMPTY
                      ? <button className="icon-btn" aria-label={`Bỏ ${m.tenNgan} khỏi ${SLOT_LABEL[i]}`} onClick={() => { const n = [...o]; n[i] = EMPTY; change(n); }}>✕</button>
                      : <span />}
                  </div>
                );
              })}
            </div>
            {active !== null && <p className="small" style={{ margin: 0 }}>Chọn món bên dưới để đặt vào {SLOT_LABEL[active]}.</p>}
            {active === null && empties === 0 && <p className="small muted" style={{ margin: 0 }}>Hũ đã đầy 3 phần. Bấm vào một ô để đổi món.</p>}
            {hasFood && <p className="small" style={{ margin: 0 }}>Có từ 1 phần ruột: tặng thêm dây thừng, tag và tem thứ hai.</p>}
            {o.includes('macaron') && <span className="badge badge-warn" style={{ alignSelf: 'flex-start' }}>Có macaron: chỉ giao trong TP.HCM.</span>}
          </section>

          <section aria-labelledby="menu-title" className="stack" style={{ gap: 8 }}>
            <h2 id="menu-title" style={{ fontSize: 22, margin: 0 }}>Menu</h2>
            <div className="menu-list">
              {FOODS.map((m) => {
                const p = priceWith(m.ma);
                const over = budget && p ? p - budget : 0;
                const disabled = target < 0;
                return (
                  <div key={m.ma} className={`menu-item ${disabled || over > 0 ? 'dim' : ''}`}>
                    <span className="swatch" style={{ background: m.mau }} aria-hidden />
                    <span>
                      <strong>{m.tenNgan}</strong> <span className="small muted">· {m.moTaPhan}</span>
                      {m.chiHcm && <><br /><span className="small muted">Chỉ giao TP.HCM</span></>}
                      {over > 0 && <><br /><span className="small" style={{ color: 'var(--error)' }}>Vượt ngân sách {formatVnd(over)}</span></>}
                    </span>
                    <span className="small">{formatVnd(m.giaPhan)}</span>
                    <button className="icon-btn" aria-label={`Thêm ${m.tenNgan}`} disabled={disabled} onClick={() => put(m.ma)}
                      style={{ border: '1px solid var(--line)', borderRadius: 999 }}>+</button>
                  </div>
                );
              })}
            </div>
          </section>

          <section aria-labelledby="ns-title" className="stack" style={{ gap: 8 }}>
            <h2 id="ns-title" style={{ fontSize: 18, margin: 0 }}>Ngân sách của bạn</h2>
            <div className="chips" role="group" aria-label="Ngân sách">
              {BUDGETS.map((b) => (
                <button key={b} className="chip" aria-pressed={budget === b}
                  onClick={() => { setBudget(b); track('budget_select', { muc: b }); }}>Dưới {formatVnd(b)}</button>
              ))}
              <button className="chip" aria-pressed={budget === null} onClick={() => setBudget(null)}>Không giới hạn</button>
            </div>
            {budget !== null && (
              <div className="small muted">
                {price <= budget ? `Còn ${formatVnd(budget - price)} trong ngân sách.` : `Hũ hiện vượt ngân sách ${formatVnd(price - budget)}.`}
              </div>
            )}
            {suggestions.length > 0 && (
              <ul className="stack" style={{ listStyle: 'none', padding: 0, margin: 0, gap: 6 }}>
                {suggestions.map((s) => (
                  <li key={s.o.join()} className="row between card" style={{ padding: '8px 12px' }}>
                    <span className="small">{configName(s.o).replace('Hũ tự ghép: ', '')} · <strong>{formatVnd(configPrice(s.o))}</strong>{s.ghiChu && <span className="muted"> ({s.ghiChu})</span>}</span>
                    <button className="btn btn-ghost btn-sm" onClick={() => change(s.o)}>Chọn</button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {preset && (
            <div className="notice row between">
              <span>{preset.ten} có sẵn cùng thành phần, giá {formatVnd(preset.gia)}{preset.gia < price ? ` (rẻ hơn ${formatVnd(price - preset.gia)})` : ''}.</span>
              <button className="btn btn-ghost btn-sm" onClick={choosePreset}>Chọn bộ có sẵn</button>
            </div>
          )}

          <div className="price-bar card">
            <div>
              <div className="small muted">{configName(o).replace('Hũ tự ghép: ', '')}</div>
              <strong style={{ fontSize: 20 }}>Tổng: {formatVnd(price)}</strong>
            </div>
            <button className="btn btn-pay" onClick={addToCart}>{editId ? 'Lưu thay đổi' : 'Thêm vào giỏ'}</button>
          </div>
          {editId && <Link href="/gio-hang" className="btn-text small">Quay lại giỏ hàng, không lưu</Link>}
        </div>
      </div>
      {ask && <ArFeedback cauHinh={o} onClose={() => { setAsk(false); }} />}
    </div>
  );
}
