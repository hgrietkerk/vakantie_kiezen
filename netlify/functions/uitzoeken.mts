import type { Config, Context } from '@netlify/functions';
import type { Plaats, Reis } from '../../src/data/types';
import { STANDAARD_REIS } from '../../src/lib/opslag';
import type { Uitzoekstand } from '../../src/lib/uitslag';
import { zoekUit } from '../lib/claude.mts';
import { opslag } from '../lib/opslag.mts';

/**
 * Zoekt op de achtergrond een plaats uit. Dat gebeurt alleen als /api/planner er een
 * beurt voor heeft gereserveerd, en per beurt één keer.
 */
export default async (req: Request, context: Context) => {
  const { id } = (await req.json().catch(() => ({}))) as { id?: unknown };
  if (typeof id !== 'string' || !/^[nwr]\d{1,15}$/.test(id)) return;
  const store = opslag(context);
  const sleutel = `uitzoeken/${id}`;

  const nu = await store.getWithMetadata(sleutel, { type: 'json' });
  const stand = nu?.data as Uitzoekstand | undefined;
  if (!nu?.etag || stand?.stand !== 'bezig' || stand.begonnen) return;
  const { modified } = await store.setJSON(sleutel, { ...stand, begonnen: true }, { onlyIfMatch: nu.etag });
  if (!modified) return;

  const plaats = (await store.get(`plaatsen/${id}`, { type: 'json' })) as Plaats | null;
  if (!plaats) return;
  const reis = ((await store.get('reis', { type: 'json' })) as Reis | null) ?? STANDAARD_REIS;
  try {
    const uitslag = await zoekUit(plaats, reis, plaats.land ? stand.bereik : 'land', stand.langs, stand.betaalwijze);
    // De plaats kan intussen verwijderd zijn.
    if (await store.get(`plaatsen/${id}`)) await store.setJSON(`uitslagen/${id}`, uitslag);
    await store.delete(sleutel);
  } catch (e) {
    console.error(e);
    await store.setJSON(sleutel, { stand: 'mislukt', reden: 'Uitzoeken is niet gelukt.' } satisfies Uitzoekstand);
  }
};

export const config: Config = { path: '/api/uitzoeken', method: 'POST', background: true };
