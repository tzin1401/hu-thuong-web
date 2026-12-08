import { getOrderForCustomer } from '@/lib/server/orders';
import { route } from '@/lib/server/http';

export const GET = route<{ params: Promise<{ ma: string }> }>(async (req, { params }) => {
  const { ma } = await params;
  const token = new URL(req.url).searchParams.get('t') ?? '';
  return Response.json(await getOrderForCustomer(ma, token), { headers: { 'Cache-Control': 'no-store' } });
});
