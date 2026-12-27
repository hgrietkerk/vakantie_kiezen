import type { Store } from '@netlify/blobs';
import type { Config, Context } from '@netlify/functions';
import { EERSTE_GEZIN, type Gezin } from '../../src/lib/gezinnen';
import { isBezig, type Uitslag, type Uitzoekstand, type Zoekvraag } from '../../src/lib/uitslag';
import { leesToegang, leesVakantie } from '../lib/gezinnen.mts';
import { algemeneOpslag, eigenSleutel, leesBetaalwijze, neemBeurt, vakantieopslag } from '../lib/opslag.mts';
import { LEEG, leesWijziging, pasToe, type Opslag, type Wijziging } from '../../src/lib/opslag';

// Alles van één vakantie, in de store van die vakantie. Elk gegeven heeft een eigen sleutel. Blobs kent geen transacties, dus zo
// overschrijven gezinsleden die tegelijk iets wijzigen elkaar niet:
//   reis                  reisinstellingen
//   plaatsen/<id>         een plaats die het gezin heeft toegevoegd
//   stemmen/<loc>/<lid>   bestaat zolang iemand op de locatie stemt
//   uitzoeken/<id>        Claude is met de plaats bezig, of het is mislukt
//   uitslagen/<id>        wat Claude over de plaats heeft gevonden
//   niveaus/<id>/<post>   hoe eenvoudig of luxe het gezin een kostenpost wil
//   vergelijk             het niveau waarop alle plaatsen worden doorgerekend
//   betaalwijze           alleen in de store van de eerste vakantie: waar al het uitzoeken van wordt betaald
//   activiteiten/<id>/<…> naam van een activiteit die het gezin wil doen
//   routes/<id>           stops en wie de route het laatst wijzigde

async function lees(context: Context, store: Store): Promise<Opslag> {
  const [{ blobs }, betaalwijze] = await Promise.all([store.list(), leesBetaalwijze(context)]);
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
      if (soort === 'routes') return { soort: 'route', route: id, ...waarde };
      return null;
    }),
  );
  const basis = { ...LEEG, uitzoeken, uitslagen, betaalwijze, eigenSleutel: !!eigenSleutel() };
  return wijzigingen.map(leesWijziging).filter((w) => w !== null).reduce(pasToe, basis);
}

/** Zet een plaats klaar voor /api/uitzoeken. */
async function startUitzoeken(context: Context, gezin: Gezin, store: Store, id: string, { bereik, langs, wens }: Zoekvraag): Promise<Response> {
  const [plaats, stand] = await Promise.all([
    store.get(`plaatsen/${id}`),
    store.get(`uitzoeken/${id}`, { type: 'json' }) as Promise<Uitzoekstand | null>,
  ]);
  if (!plaats) return Response.json({ fout: 'Onbekende plaats' }, { status: 404 });
  if (!isBezig(stand ?? undefined)) {
    const betaalwijze = await leesBetaalwijze(context);
    const limiet = await neemBeurt(betaalwijze, gezin);
    if (limiet) return Response.json({ limiet }, { status: 429 });
    await store.setJSON(`uitzoeken/${id}`, { stand: 'bezig', sinds: new Date().toISOString(), bereik, langs, wens, betaalwijze } satisfies Uitzoekstand);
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

async function bewaar(store: Store, w: Exclude<Wijziging, { soort: 'uitzoeken' | 'betaalwijze' }>) {
  switch (w.soort) {
    case 'reis':
      return store.setJSON('reis', w.reis);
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
    case 'stem': {
      const sleutel = `stemmen/${w.locatie}/${w.lid}`;
      return w.voor ? store.setJSON(sleutel, true) : store.delete(sleutel);
    }
    case 'route':
      return store.setJSON(`routes/${w.route}`, { stops: w.stops, door: w.door });
    case 'routeWeg':
      return store.delete(`routes/${w.route}`);
  }
}

export default async (req: Request, context: Context) => {
  const gezin = await leesToegang(req, context);
  if (!gezin) return Response.json({ fout: 'Gezinscode nodig' }, { status: 401 });
  const vakantie = await leesVakantie(req, context, gezin);
  if (!vakantie) return Response.json({ fout: 'Onbekende vakantie' }, { status: 404 });
  const store = vakantieopslag(context, vakantie.id);
  if (req.method === 'GET') {
    return Response.json(await lees(context, store), { headers: { 'cache-control': 'no-store' } });
  }
  const wijziging = leesWijziging(await req.json().catch(() => null));
  if (!wijziging) return Response.json({ fout: 'Ongeldige wijziging' }, { status: 400 });
  if (wijziging.soort === 'uitzoeken') return startUitzoeken(context, gezin, store, wijziging.id, wijziging);
  if (wijziging.soort === 'betaalwijze') {
    if (gezin.id !== EERSTE_GEZIN) return Response.json({ fout: 'Alleen voor het eerste gezin' }, { status: 403 });
    await algemeneOpslag(context).setJSON('betaalwijze', wijziging.betaalwijze);
    return new Response(null, { status: 204 });
  }
  await bewaar(store, wijziging);
  return new Response(null, { status: 204 });
};

export const config: Config = { path: '/api/planner', method: ['GET', 'POST'] };
