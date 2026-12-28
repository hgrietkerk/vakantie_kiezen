import type { Config, Context } from '@netlify/functions';
import { leesCode } from '../../src/lib/gezinnen';
import { meldGezinAan } from '../lib/gezinnen.mts';
import { gezinsopslag } from '../lib/opslag.mts';

const json = (inhoud: unknown, status = 200) => Response.json(inhoud, { status, headers: { 'cache-control': 'no-store' } });

/** Meldt een apparaat aan met de code van het gezin; geeft de sleutel die het apparaat bewaart. */
export default async (req: Request, context: Context) => {
  const { code } = ((await req.json().catch(() => null)) ?? {}) as { code?: unknown };
  const gelezen = typeof code === 'string' ? leesCode(code) : '';
  if (!gelezen || gelezen.length > 30) return json({ fout: 'Ongeldige code' }, 400);
  const uit = await meldGezinAan(gezinsopslag(context), gelezen);
  if (uit === 'dicht') return json({ fout: 'Te vaak geprobeerd' }, 429);
  return uit === 'fout' ? json({ fout: 'Code klopt niet' }, 422) : json(uit);
};

export const config: Config = { path: '/api/aanmelden', method: 'POST' };
