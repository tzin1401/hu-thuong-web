'use client';
// Giỏ hàng lưu trong localStorage (§4.4) + trạng thái giao diện nhỏ (ngăn kéo giỏ, thông báo).
import { useSyncExternalStore } from 'react';
import { CARD_SKU, CUSTOM_SKU, PRODUCT_BY_SKU, type MenuCode } from '@/lib/catalog';
import { lineKey, normalizeConfig, normalizeOptions, type TuyChon } from '@/lib/domain/pricing';
import { MAX_CARDS, MAX_PER_LINE } from '@/lib/domain/rules';

export type CartItem = { id: string; sku: string; cauHinh: MenuCode[] | null; tuyChon?: TuyChon | null; soLuong: number };
type Toast = { msg: string; error?: boolean; id: number };
type State = { items: CartItem[]; drawer: boolean; toast: Toast | null; bump: number; ready: boolean };

const KEY = 'ht_cart_v1';
const EMPTY: State = { items: [], drawer: false, toast: null, bump: 0, ready: false };
let state = EMPTY;
let started = false;
const subs = new Set<() => void>();

const valid = (i: CartItem) =>
  i && typeof i.id === 'string' && Number.isInteger(i.soLuong) && i.soLuong >= 1 &&
  (i.sku === CUSTOM_SKU ? !!normalizeConfig(i.cauHinh) : !!PRODUCT_BY_SKU[i.sku]);

function read(): CartItem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(raw) ? raw.filter(valid).map((i: CartItem) => ({ ...i, tuyChon: i.sku === CUSTOM_SKU ? normalizeOptions(i.tuyChon) : null })) : [];
  } catch {
    return [];
  }
}

function start() {
  if (started || typeof window === 'undefined') return;
  started = true;
  state = { ...state, items: read(), ready: true };
  // Đồng bộ giữa các tab
  window.addEventListener('storage', (e) => { if (e.key === KEY) set({ items: read() }); });
}

function set(patch: Partial<State>, persist = false) {
  state = { ...state, ...patch };
  if (persist) localStorage.setItem(KEY, JSON.stringify(state.items));
  subs.forEach((f) => f());
}

function subscribe(f: () => void) {
  start();
  subs.add(f);
  return () => { subs.delete(f); };
}

export const useStore = () => useSyncExternalStore(subscribe, () => (start(), state), () => EMPTY);
export const cartItems = () => (start(), state.items);

export const maxQty = (sku: string) => (sku === CARD_SKU ? MAX_CARDS : MAX_PER_LINE);

let toastTimer: ReturnType<typeof setTimeout> | undefined;
export function showToast(msg: string, error = false) {
  set({ toast: { msg, error, id: Date.now() } });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => set({ toast: null }), 3000);
}

export function addItem(sku: string, cauHinh: MenuCode[] | null = null, qty = 1, silent = false, tuyChon: unknown = null) {
  start();
  const o = sku === CUSTOM_SKU ? normalizeConfig(cauHinh) : null;
  const tc = sku === CUSTOM_SKU ? normalizeOptions(tuyChon) : null;
  const key = lineKey(sku, o, tc);
  const items = [...state.items];
  const i = items.findIndex((x) => lineKey(x.sku, x.cauHinh, x.tuyChon ?? null) === key);
  if (i >= 0) items[i] = { ...items[i], soLuong: Math.min(maxQty(sku), items[i].soLuong + qty) };
  else items.push({ id: crypto.randomUUID(), sku, cauHinh: o, tuyChon: tc, soLuong: Math.min(maxQty(sku), qty) });
  set({ items, bump: state.bump + 1 }, true);
  if (!silent) showToast('Đã thêm vào giỏ');
}

export function setQty(id: string, n: number) {
  set({ items: state.items.map((x) => (x.id === id ? { ...x, soLuong: Math.max(1, Math.min(maxQty(x.sku), n)) } : x)) }, true);
}

export const removeItem = (id: string) => set({ items: state.items.filter((x) => x.id !== id) }, true);
export const clearCart = () => set({ items: [] }, true);

// Sửa hũ tự ghép từ giỏ: cập nhật đúng món đó; trùng cấu hình, thiệp và phụ kiện với món khác thì gộp
export function updateConfig(id: string, cauHinh: MenuCode[], tuyChon: unknown = null) {
  start();
  const o = normalizeConfig(cauHinh);
  const tc = normalizeOptions(tuyChon);
  const cur = state.items.find((x) => x.id === id);
  if (!o || !cur) return false;
  const key = lineKey(CUSTOM_SKU, o, tc);
  const dup = state.items.find((x) => x.id !== id && lineKey(x.sku, x.cauHinh, x.tuyChon ?? null) === key);
  const items = dup
    ? state.items.filter((x) => x.id !== id).map((x) => (x === dup ? { ...x, soLuong: Math.min(MAX_PER_LINE, x.soLuong + cur.soLuong) } : x))
    : state.items.map((x) => (x.id === id ? { ...x, cauHinh: o, tuyChon: tc } : x));
  set({ items }, true);
  showToast('Đã lưu thay đổi');
  return true;
}

export const openDrawer = () => set({ drawer: true });
export const closeDrawer = () => set({ drawer: false });

// Cờ trong phiên: đã xem AR, đã hiện phiếu góp ý
export const sessionFlag = (name: string, value?: boolean) => {
  if (typeof window === 'undefined') return false;
  if (value !== undefined) sessionStorage.setItem('ht_' + name, value ? '1' : '');
  return sessionStorage.getItem('ht_' + name) === '1';
};
