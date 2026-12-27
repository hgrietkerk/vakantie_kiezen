import type { Config, Context } from '@netlify/functions';
import type { Plaats, Reis, Stop } from '../../src/data/types';
import { STANDAARD_REIS } from '../../src/lib/opslag';
import type { Uitslag, Uitzoekstand } from '../../src/lib/uitslag';
import { zoekUit, type Ingesteld } from '../lib/claude.mts';
import { leesToegang, leesVakantie } from '../lib/gezinnen.mts';
import { vakantieopslag } from '../lib/opslag.mts';
import type { Store } from '@netlify/blobs';

/** De route die het gezin nu ziet en de activiteiten die het koos. */
async function leesIngesteld(store: Store, id: string, eigen?: Stop[]): Promise<Ingesteld | undefined> {
  const route = eigen ?? ((await store.get(`uitslagen/${id}`, { type: 'json' })) as Uitslag | null)?.route;
  if (!route?.length) return undefined;
  const { blobs } = await store.list({ prefix: `activiteiten/${id}/` });
  const namen = await Promise.all(blobs.map(({ key }) => store.get(key, { type: 'json' }) as Promise<string | null>));
  return { route, activiteiten: namen.filter((n) => n !== null) };
}

/**
 * Zoekt op de achtergrond een plaats uit. Dat gebeurt alleen als /api/planner er een
 * beurt voor heeft gereserveerd, en per beurt één keer.
 */
export default async (req: Request, context: Context) => {
  const { id } = (await req.json().catch(() => ({}))) as { id?: unknown };
  if (typeof id !== 'string' || !/^[nwr]\d{1,15}$/.test(id)) return;
  const gezin = await leesToegang(req, context);
  const vakantie = gezin && (await leesVakantie(req, context, gezin));
  if (!vakantie) return;
  const store = vakantieopslag(context, vakantie.id);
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
    const aangepast = await store.getWithMetadata(`routes/${id}`, { type: 'json' });
    const ingesteld = stand.wens === undefined ? undefined : await leesIngesteld(store, id, aangepast?.data.stops);
    const uitslag = await zoekUit(plaats, reis, { ...stand, bereik: plaats.land ? stand.bereik : 'land' },
      { gebied: vakantie.gebied, samenstelling: gezin.samenstelling }, ingesteld, stand.betaalwijze);
    // De plaats kan intussen verwijderd zijn.
    if (await store.get(`plaatsen/${id}`)) {
      await store.setJSON(`uitslagen/${id}`, uitslag);
      // De nieuwe uitslag heeft een eigen route. Is de aangepaste intussen weer gewijzigd, dan blijft die staan.
      if (aangepast && uitslag.route?.length && (await store.getMetadata(`routes/${id}`))?.etag === aangepast.etag) {
        await store.delete(`routes/${id}`);
      }
    }
    await store.delete(sleutel);
  } catch (e) {
    console.error(e);
    await store.setJSON(sleutel, { stand: 'mislukt', reden: 'Uitzoeken is niet gelukt.' } satisfies Uitzoekstand);
  }
};

export const config: Config = { path: '/api/uitzoeken', method: 'POST', background: true };
