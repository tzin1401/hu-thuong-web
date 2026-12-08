import { db } from '@/lib/server/db';
import { normalizeConfig } from '@/lib/domain/pricing';
import { AppError, clientIp, readJson, route, str } from '@/lib/server/http';
import { allow, ipKey } from '@/lib/server/rate-limit';

const score = (v: unknown) => (Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 5 ? (v as number) : null);

// Phiếu góp ý sau AR (§4.3.8): không thu thông tin cá nhân
export const POST = route(async (req) => {
  const b = await readJson(req);
  const [h, t, d] = [score(b.diem_huu_ich), score(b.diem_tu_tin), score(b.diem_de_dung)];
  if (!h || !t || !d) throw new AppError('VALIDATION', 'Vui lòng chấm điểm cả 3 câu.');
  if (!(await allow(ipKey('feedback', clientIp(req)), 10, 600)))
    throw new AppError('QUA_NHIEU_YEU_CAU', 'Bạn thao tác hơi nhanh. Vui lòng thử lại sau ít phút.', 429);
  const thietBi = ['android', 'ios', 'desktop'].includes(str(b.thiet_bi)) ? str(b.thiet_bi) : null;
  const cauHinh = normalizeConfig(b.cau_hinh);
  const sql = db();
  await sql`insert into ar_feedback (phien, diem_huu_ich, diem_tu_tin, diem_de_dung, gop_y, thiet_bi, cau_hinh, da_xem_ar)
    values (${str(b.phien).slice(0, 64) || null}, ${h}, ${t}, ${d}, ${str(b.gop_y).slice(0, 1000) || null}, ${thietBi},
            ${cauHinh ? sql.json(cauHinh) : null}, ${b.da_xem_ar !== false})`;
  return new Response(null, { status: 201 });
});
