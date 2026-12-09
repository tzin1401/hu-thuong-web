'use client';
// Trang Tự ghép hũ (§4.3): thả từng phần món tới khi hũ gần đầy, menu, thiệp + phụ kiện, ngân sách, so sánh bộ có sẵn, 3D/AR, sửa từ giỏ.
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { MODELS_VERSION } from '@/lib/models-version';
import {
  BUDGETS, BUDGET_SUGGESTIONS, CARD_MSG_MAX, JAR_CAPACITY, CARD_STYLES, CUSTOM_SKU, DECOR, MENU, MENU_BY_CODE,
  type CardStyle, type DecorCode, type MenuCode,
} from '@/lib/catalog';
import { configName, configPrice, configSku, fillOf, fits, modelFile, normalizeConfig, normalizeOptions, presetFor } from '@/lib/domain/pricing';
import { formatVnd } from '@/lib/domain/format';
import { addItem, cartItems, openDrawer, removeItem, sessionFlag, updateConfig } from '@/lib/client/store';
import { track } from '@/lib/client/track';
import Jar3D from './Jar3D';
import type { JarSpec } from '@/lib/jar3d/scene';
import { Sticker } from './Stickers';
import ArFeedback, { shouldAskFeedback } from './ArFeedback';

const EMPTY: MenuCode = 'do-rieng';
const pct = (v: number) => Math.round(v * 100);

export default function Studio() {
  const router = useRouter();
  const params = useSearchParams();
  const [o, setO] = useState<MenuCode[]>(() => normalizeConfig(params.get('o')?.split(',').filter(Boolean) ?? []) ?? []);
  const [mode, setMode] = useState<'khi-tang' | 'chau-cay'>(params.get('che-do') === 'chau-cay' ? 'chau-cay' : 'khi-tang');
  const [budget, setBudget] = useState<number | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [ask, setAsk] = useState(false);
  const [thiep, setThiep] = useState<CardStyle>('hat-giong');
  const [loi, setLoi] = useState('');
  const [decor, setDecor] = useState<DecorCode[]>([]);
  const [writing, setWriting] = useState(false);

  // Mở từ nút "Sửa" trong giỏ: chỉ nhận khi món đó còn trong giỏ
  useEffect(() => {
    const id = params.get('sua');
    const item = id ? cartItems().find((i) => i.id === id && i.sku === CUSTOM_SKU) : undefined;
    setEditId(item ? item.id : null);
    if (item?.tuyChon) { setThiep(item.tuyChon.thiep); setLoi(item.tuyChon.loi); setDecor(item.tuyChon.trangTri); }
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
  const hasFood = o.some((c) => c !== EMPTY);
  const preset = presetFor(o);
  const fill = fillOf(o);

  const change = useCallback((next: MenuCode[]) => {
    const n = normalizeConfig(next);
    if (!n) return;
    setO(n);
    track('studio_change', { cau_hinh: n, gia: configPrice(n) });
  }, []);

  // Món mới luôn thả lên trên cùng (chọn trước nằm dưới)
  const put = (code: MenuCode) => change([...o, code]);
  const removeAt = (i: number) => change(o.filter((_, k) => k !== i));
  const priceWith = (code: MenuCode) => configPrice([...o, code]);

  const onArExit = useCallback(() => { if (shouldAskFeedback()) setAsk(true); }, []);

  const tuyChon = { thiep, loi, trangTri: decor };
  function addToCart() {
    if (editId) {
      updateConfig(editId, o, tuyChon);
      router.push('/gio-hang');
      return;
    }
    addItem(CUSTOM_SKU, o, 1, false, tuyChon);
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
  const src = `/models/${mode === 'chau-cay' ? 'hu_chau-cay.glb' : modelFile(o)}?v=${MODELS_VERSION}`;
  const alt = mode === 'chau-cay' ? 'Mô hình 3D hũ đã thành chậu cây'
    : `Mô hình 3D hũ tự ghép: ${o.map((c) => MENU_BY_CODE[c].tenNgan.toLowerCase()).join(', ')}`;
  const spec = useMemo<JarSpec>(() => (mode === 'chau-cay' ? { kind: 'plant' } : { kind: 'custom', slots: o, decor }), [mode, o, decor]);
  const card = useMemo(() => (mode === 'chau-cay' ? null : { thiep, loi }), [mode, thiep, loi]);
  const toggleDecor = (d: DecorCode) => {
    const next = decor.includes(d) ? decor.filter((x) => x !== d) : [...decor, d];
    setDecor(normalizeOptions({ trangTri: next, thiep: 'kraft' })!.trangTri); // giữ thứ tự cố định
    track('studio_change', { cau_hinh: o, trang_tri: next });
  };
  const openCard = () => { setMode('khi-tang'); setWriting(true); };

  return (
    <div className="container studio-page">
      <div className="page-head">
        <h1 className="collage-h1">Tự ghép hũ <Sticker name="jar" size={44} className="wiggle" /></h1>
        <p className="muted">Bấm + để thả từng món vào hũ, thả tới khi gần đầy. Món chọn trước nằm dưới. Bấm vào tấm thiệp để viết lời nhắn.</p>
      </div>
      <div className="studio">
        <div className="studio-stage">
          <Jar3D
            spec={spec}
            card={card}
            onCardClick={openCard}
            cardZoom={writing}
            label={alt}
            arFallback={src}
            cauHinh={o}
            onArExit={onArExit}
            toolbar={
              <div className="seg" role="group" aria-label="Chế độ xem">
                <button aria-pressed={mode === 'khi-tang'} onClick={() => setMode('khi-tang')}>Khi tặng</button>
                <button aria-pressed={mode === 'chau-cay'} onClick={() => { setWriting(false); setMode('chau-cay'); }}>Thành chậu cây</button>
              </div>
            }
          />
          {writing && (
            <div className="card-editor pop-in" role="dialog" aria-label="Viết lời nhắn lên thiệp">
              <div className="row between">
                <strong className="hand" style={{ fontSize: 22 }}>Lời nhắn trên thiệp</strong>
                <button className="btn btn-sm" onClick={() => setWriting(false)}>Xong</button>
              </div>
              <div className="card-styles" role="radiogroup" aria-label="Kiểu thiệp">
                {CARD_STYLES.map((c) => (
                  <button key={c.ma} role="radio" aria-checked={thiep === c.ma} className="card-style" onClick={() => setThiep(c.ma)}
                    style={{ '--nen': c.nen, '--vien': c.vien } as React.CSSProperties} title={c.ten}>
                    <span className="sr-only">{c.ten}</span>
                  </button>
                ))}
              </div>
              <textarea className="hand-input" value={loi} maxLength={CARD_MSG_MAX} rows={3} autoFocus
                placeholder="Ví dụ: Chúc mẹ luôn vui, con thương mẹ nhiều!" aria-label="Lời nhắn"
                onChange={(e) => setLoi(e.target.value.replace(/\n{3,}/g, '\n\n'))} />
              <div className="row between small muted">
                <span>Hũ Thương sẽ viết tay lời này lên thiệp thật.</span>
                <span>{loi.length}/{CARD_MSG_MAX}</span>
              </div>
            </div>
          )}
        </div>

        <div className="stack" style={{ gap: 20 }}>
          <section aria-labelledby="o-title" className="stack" style={{ gap: 8 }}>
            <h2 id="o-title" className="section-title"><Sticker name="star" size={26} /> Trong hũ có gì</h2>
            <div className="fill-meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct(fill)} aria-label="Mức đầy của hũ">
              <div className="fill-bar" style={{ width: `${pct(fill)}%` }} />
              <div className="fill-reserve" style={{ left: `${pct(JAR_CAPACITY)}%` }} title="Chừa cho phụ kiện" />
            </div>
            <div className="row between small" style={{ margin: 0 }}>
              <span>Hũ đầy <strong>{pct(fill)}%</strong></span>
              <span className="muted">{fill >= JAR_CAPACITY - 0.13 ? 'Gần đầy, phần trên cùng để dành cho phụ kiện' : 'Bấm + ở Menu để thả thêm món'}</span>
            </div>
            {o.length === 0
              ? <p className="small muted" style={{ margin: 0 }}>Hũ đang trống. Bấm + ở Menu, món sẽ rơi vào hũ theo thứ tự bạn chọn.</p>
              : (
                <ol className="slots" reversed>
                  {[...o].map((code, i) => ({ code, i })).reverse().map(({ code, i }) => {
                    const m = MENU_BY_CODE[code];
                    const where = i === 0 ? ' · đáy' : i === o.length - 1 ? ' · trên cùng' : '';
                    return (
                      <li key={`${i}-${code}`} className="slot pop-in">
                        <span className="swatch" style={{ background: code === EMPTY ? 'repeating-linear-gradient(45deg,#fff,#fff 4px,#eee 4px,#eee 8px)' : m.mau }} aria-hidden />
                        <span>
                          <span className="small muted">Phần {i + 1}{where}</span><br />
                          {code === EMPTY ? <span>Chừa chỗ cho đồ riêng (thư tay, ảnh, vé)</span> : <strong>{m.tenNgan}</strong>}
                        </span>
                        <button className="icon-btn" aria-label={`Bỏ phần ${i + 1}: ${m.tenNgan}`} onClick={() => removeAt(i)}>✕</button>
                      </li>
                    );
                  })}
                </ol>
              )}
            {hasFood && <p className="small" style={{ margin: 0 }}>Có từ 1 phần ruột: tặng thêm dây thừng, tag và tem thứ hai.</p>}
            {o.includes('macaron') && <span className="badge badge-warn" style={{ alignSelf: 'flex-start' }}>Có macaron: chỉ giao trong TP.HCM.</span>}
          </section>

          <section aria-labelledby="thiep-title" className="stack panel" style={{ gap: 10 }}>
            <h2 id="thiep-title" className="section-title"><Sticker name="heart" size={26} /> Thiệp & phụ kiện tặng kèm</h2>
            <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
              <div className="card-styles" role="radiogroup" aria-label="Kiểu thiệp">
                {CARD_STYLES.map((c) => (
                  <button key={c.ma} role="radio" aria-checked={thiep === c.ma} className="card-style" onClick={() => setThiep(c.ma)}
                    style={{ '--nen': c.nen, '--vien': c.vien } as React.CSSProperties} title={c.ten}>
                    <span className="sr-only">{c.ten}</span>
                  </button>
                ))}
              </div>
              <span className="small">{CARD_STYLES.find((c) => c.ma === thiep)!.ten}</span>
            </div>
            <button className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }} onClick={openCard}>
              ✎ {loi ? 'Sửa lời nhắn' : 'Viết lời nhắn lên thiệp'}
            </button>
            {loi && <p className="hand card-msg" style={{ margin: 0 }}>“{loi}”</p>}
            <div className="decor-list" role="group" aria-label="Phụ kiện miễn phí">
              {DECOR.map((d) => (
                <button key={d.ma} className="decor-chip" aria-pressed={decor.includes(d.ma)} onClick={() => toggleDecor(d.ma)}>
                  <span className="dot" style={{ background: d.mau }} aria-hidden />
                  <span><strong>{d.ten}</strong><br /><span className="small muted">{d.moTa}</span></span>
                </button>
              ))}
            </div>
            <p className="small muted" style={{ margin: 0 }}>Phụ kiện tặng miễn phí, không đổi giá hũ.</p>
          </section>

          <section aria-labelledby="menu-title" className="stack" style={{ gap: 8 }}>
            <h2 id="menu-title" className="section-title"><Sticker name="cookie" size={26} /> Menu</h2>
            <div className="menu-list">
              {MENU.map((m) => {
                const p = priceWith(m.ma);
                const over = budget ? p - budget : 0;
                const disabled = !fits([...o, m.ma]);
                return (
                  <div key={m.ma} className={`menu-item ${disabled || over > 0 ? 'dim' : ''}`}>
                    <span className="swatch" style={{ background: m.mau }} aria-hidden />
                    <span>
                      <strong>{m.tenNgan}</strong> <span className="small muted">· {m.moTaPhan}</span>
                      {m.chiHcm && <><br /><span className="small muted">Chỉ giao TP.HCM</span></>}
                      {over > 0 && <><br /><span className="small" style={{ color: 'var(--error)' }}>Vượt ngân sách {formatVnd(over)}</span></>}
                      {disabled && <><br /><span className="small muted">Không còn đủ chỗ (cần {pct(m.theTich)}% hũ)</span></>}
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
            <h2 id="ns-title" className="section-title small-title">Ngân sách của bạn</h2>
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
