import { db } from '@/lib/server/db';
import { newReturnId } from '@/lib/server/admin';
import { normalizePhone } from '@/lib/domain/phone';
import { AppError, clientIp, route, str } from '@/lib/server/http';
import { allow, ipKey } from '@/lib/server/rate-limit';

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const CACH_GUI = ['buu_cuc', 'mang_toi', 'kem_don_sau'];

// Đăng ký gửi lại hũ (§4.9). Gửi bằng FormData vì có thể kèm ảnh.
export const POST = route(async (req) => {
  let form: FormData;
  try { form = await req.formData(); } catch { throw new AppError('VALIDATION', 'Dữ liệu gửi lên không đúng.'); }
  const f: Record<string, string> = {};
  const ten = str(form.get('ten'));
  if (ten.length < 2 || ten.length > 50) f.ten = 'Vui lòng nhập họ và tên (2–50 ký tự).';
  const sdt = normalizePhone(form.get('sdt'));
  if (!sdt) f.sdt = 'Số điện thoại chưa đúng. Ví dụ: 0901234567.';
  const soHu = Number(form.get('so_hu'));
  if (!Number.isInteger(soHu) || soHu < 1 || soHu > 10) f.so_hu = 'Số hũ từ 1 đến 10.';
  const cachGui = str(form.get('cach_gui'));
  if (!CACH_GUI.includes(cachGui)) f.cach_gui = 'Vui lòng chọn cách gửi.';
  const ghiChu = str(form.get('ghi_chu')).slice(0, 300) || null;
  const anh = form.get('anh');
  let photo: Buffer | null = null, photoType: string | null = null;
  if (anh instanceof File && anh.size > 0) {
    if (!PHOTO_TYPES.includes(anh.type) || anh.size > 3 * 1024 * 1024) f.anh = 'Ảnh phải là jpg, png hoặc webp, tối đa 3 MB.';
    else { photo = Buffer.from(await anh.arrayBuffer()); photoType = anh.type; }
  }
  if (Object.keys(f).length) throw new AppError('VALIDATION', 'Vui lòng kiểm tra lại thông tin.', 400, f);
  if (!(await allow(ipKey('return', clientIp(req)), 5, 600)))
    throw new AppError('QUA_NHIEU_YEU_CAU', 'Bạn thao tác hơi nhanh. Vui lòng thử lại sau ít phút.', 429);

  const id = newReturnId();
  await db()`insert into jar_returns (id, ten, sdt, so_hu, cach_gui, anh, anh_loai, ghi_chu)
    values (${id}, ${ten}, ${sdt}, ${soHu}, ${cachGui}, ${photo}, ${photoType}, ${ghiChu})`;
  return Response.json({ id }, { status: 201 });
});
