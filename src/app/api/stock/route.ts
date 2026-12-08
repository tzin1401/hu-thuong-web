import { getStock } from '@/lib/server/orders';
import { route } from '@/lib/server/http';

export const GET = route(async () => Response.json(await getStock(), { headers: { 'Cache-Control': 'no-store' } }));
