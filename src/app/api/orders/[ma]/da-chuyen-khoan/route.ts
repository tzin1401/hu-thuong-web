import { claimTransfer } from '@/lib/server/orders';
import { route } from '@/lib/server/http';
import { serverEvent } from '@/lib/server/events';

export const POST = route<{ params: Promise<{ ma: string }> }>(async (req, { params }) => {
  const { ma } = await params;
  const r = await claimTransfer(ma, new URL(req.url).searchParams.get('t') ?? '');
  await serverEvent('payment_claimed', { ma_don: ma });
  return Response.json(r);
});
