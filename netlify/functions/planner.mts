import type { Store } from '@netlify/blobs';
import type { Config, Context } from '@netlify/functions';
import type { Bereik, Gezinslid } from '../../src/data/types';
import { isBezig, type Uitslag, type Uitzoekstand } from '../../src/lib/uitslag';
import { eigenSleutel, leesBetaalwijze, neemBeurt, opslag } from '../lib/opslag.mts';
import { LEEG, leesWijziging, pasToe, type Opslag, type Wijziging } from '../../src/lib/opslag';

// Elk gegeven heeft een eigen sleutel. Blobs kent geen transacties, dus zo
// overschrijven gezinsleden die tegelijk iets wijzigen elkaar niet:
//   reis                  reisinstellingen
//   plaatsen/<id>         een plaats die het gezin heeft toegevoegd
//   namen/<lid>           naam van een gezinslid
//   stemmen/<loc>/<lid>   bestaat zolang iemand op de locatie stemt
//   uitzoeken/<id>        Claude is met de plaats bezig, of het is mislukt
//   uitslagen/<id>        wat Claude over de plaats heeft gevonden
//   niveaus/<id>/<post>   hoe eenvoudig of luxe het gezin een kostenpost wil
//   vergelijk             het niveau waarop alle plaatsen worden doorgerekend
//   betaalwijze           waar het uitzoeken van wordt betaald
//   activiteiten/<id>/<…> naam van een activiteit die het gezin wil doen
//   routes/<id>           stops en wie de route het laatst wijzigde

async function lees(store: Store): Promise<Opslag> {
  const [{ blobs }, betaalwijze] = await Promise.all([store.list(), leesBetaalwijze(store)]);
  const uitzoeken: Record<string, Uitzoekstand> = {};
  const uitslagen: Record<string, Uitslag> = {};
  const wijzigingen = await Promise.all(
    blobs.map(async ({ key }): Promise<unknown> => {
      const [soort, id, lid] = key.split('/');
      if (soort === 'betaalwijze') return null; // al gelezen
      if (soort === 'stemmen') return { soort: 'stem', locatie: id, lid, voor: true };
      const waarde = await store.get(key, { type: 'json' });
      if (waarde === null) return null; // net verwijderd
      if (soort === 'uitzoeken') uitzoeken[id] = waarde;
      if (soort === 'uitslagen') uitslagen[id] = waarde;
      if (soort === 'niveaus') return { soort: 'niveau', id, post: lid, niveau: waarde };
      if (soort === 'activiteiten') return { soort: 'activiteit', id, naam: waarde, kies: true };
      if (soort === 'vergelijk') return { soort: 'vergelijk', niveau: waarde };
      if (soort === 'reis') return { soort: 'reis', reis: waarde };
      if (soort === 'plaatsen') return { soort: 'plaats', plaats: waarde };
      if (soort === 'namen') return { soort: 'naam', lid: id, naam: waarde };
      if (soort === 'routes') return { soort: 'route', route: id, ...waarde };
      return null;
    }),
  );
  const basis = { ...LEEG, uitzoeken, uitslagen, betaalwijze, eigenSleutel: !!eigenSleutel() };
  return wijzigingen.map(leesWijziging).filter((w) => w !== null).reduce(pasToe, basis);
}

/** Zet een plaats klaar voor /api/uitzoeken. */
async function startUitzoeken(store: Store, id: string, bereik: Bereik, langs?: string): Promise<Response> {
  const [plaats, stand] = await Promise.all([
    store.get(`plaatsen/${id}`),
    store.get(`uitzoeken/${id}`, { type: 'json' }) as Promise<Uitzoekstand | null>,
  ]);
  if (!plaats) return Response.json({ fout: 'Onbekende plaats' }, { status: 404 });
  if (!isBezig(stand ?? undefined)) {
    const betaalwijze = await leesBetaalwijze(store);
    const limiet = await neemBeurt(betaalwijze);
    if (limiet) return Response.json({ limiet }, { status: 429 });
    await store.setJSON(`uitzoeken/${id}`, { stand: 'bezig', sinds: new Date().toISOString(), bereik, langs, betaalwijze } satisfies Uitzoekstand);
  }
  return new Response(null, { status: 204 });
}

/** De plaats zelf gaat als laatste, zodat een afgebroken verwijdering zichtbaar blijft en opnieuw kan. */
async function verwijder(store: Store, id: string) {
  const lijsten = await Promise.all(['stemmen', 'niveaus', 'activiteiten'].map((soort) => store.list({ prefix: `${soort}/${id}/` })));
  const sleutels = lijsten.flatMap(({ blobs }) => blobs.map(({ key }) => key));
  await Promise.all([...sleutels, `uitzoeken/${id}`, `uitslagen/${id}`, `routes/${id}`].map((sleutel) => store.delete(sleutel)));
  await store.delete(`plaatsen/${id}`);
}

/** Een naam als deel van een sleutel: alleen letters, cijfers, - en _. */
const sleuteldeel = (naam: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(naam))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function bewaar(store: Store, w: Exclude<Wijziging, { soort: 'uitzoeken' }>) {
  switch (w.soort) {
    case 'reis':
      return store.setJSON('reis', w.reis);
    case 'betaalwijze':
      return store.setJSON('betaalwijze', w.betaalwijze);
    case 'plaats':
      return store.setJSON(`plaatsen/${w.plaats.id}`, w.plaats);
    case 'plaatsWeg':
      return Promise.all(w.ids.map((id) => verwijder(store, id)));
    case 'niveau':
      return store.setJSON(`niveaus/${w.id}/${w.post}`, w.niveau);
    case 'vergelijk':
      return w.niveau ? store.setJSON('vergelijk', w.niveau) : store.delete('vergelijk');
    case 'activiteit': {
      const sleutel = `activiteiten/${w.id}/${sleuteldeel(w.naam)}`;
      return w.kies ? store.setJSON(sleutel, w.naam) : store.delete(sleutel);
    }
    case 'naam':
      return store.setJSON(`namen/${w.lid}`, w.naam);
    case 'stem': {
      const sleutel = `stemmen/${w.locatie}/${w.lid satisfies Gezinslid}`;
      return w.voor ? store.setJSON(sleutel, true) : store.delete(sleutel);
    }
    case 'route':
      return store.setJSON(`routes/${w.route}`, { stops: w.stops, door: w.door });
    case 'routeWeg':
      return store.delete(`routes/${w.route}`);
  }
}

export default async (req: Request, context: Context) => {
  const store = opslag(context);
  if (req.method === 'GET') {
    return Response.json(await lees(store), { headers: { 'cache-control': 'no-store' } });
  }
  const wijziging = leesWijziging(await req.json().catch(() => null));
  if (!wijziging) return Response.json({ fout: 'Ongeldige wijziging' }, { status: 400 });
  if (wijziging.soort === 'uitzoeken') return startUitzoeken(store, wijziging.id, wijziging.bereik, wijziging.langs);
  await bewaar(store, wijziging);
  return new Response(null, { status: 204 });
};

export const config: Config = { path: '/api/planner', method: ['GET', 'POST'] };
