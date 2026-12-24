import { getStore, type Store } from '@netlify/blobs';
import type { Config, Context } from '@netlify/functions';
import type { Gezinslid } from '../../src/data/types';
import { LEEG, leesWijziging, pasToe, type Opslag, type Wijziging } from '../../src/lib/opslag';

// Elk gegeven heeft een eigen sleutel. Blobs kent geen transacties, dus zo
// overschrijven gezinsleden die tegelijk iets wijzigen elkaar niet:
//   reis                  reisinstellingen
//   plaatsen/<id>         een plaats die het gezin heeft toegevoegd
//   namen/<lid>           naam van een gezinslid
//   stemmen/<loc>/<lid>   bestaat zolang iemand op de locatie stemt
//   routes/<id>           stops en wie de route het laatst wijzigde

/** Productie en previews krijgen elk een eigen store, zodat testen geen echte keuzes raakt. */
function opslag(context: Context): Store {
  const omgeving = context.deploy?.context ?? 'dev';
  const name = omgeving === 'production' ? 'vakantieplanner' : `vakantieplanner-${omgeving.replace(/[^\w-]/g, '-')}`.slice(0, 64);
  return getStore({ name, consistency: 'strong' });
}

async function lees(store: Store): Promise<Opslag> {
  const { blobs } = await store.list();
  const wijzigingen = await Promise.all(
    blobs.map(async ({ key }): Promise<unknown> => {
      const [soort, id, lid] = key.split('/');
      if (soort === 'stemmen') return { soort: 'stem', locatie: id, lid, voor: true };
      const waarde = await store.get(key, { type: 'json' });
      if (waarde === null) return null; // net verwijderd
      if (soort === 'reis') return { soort: 'reis', reis: waarde };
      if (soort === 'plaatsen') return { soort: 'plaats', plaats: waarde };
      if (soort === 'namen') return { soort: 'naam', lid: id, naam: waarde };
      if (soort === 'routes') return { soort: 'route', route: id, ...waarde };
      return null;
    }),
  );
  return wijzigingen.map(leesWijziging).filter((w) => w !== null).reduce(pasToe, LEEG);
}

async function bewaar(store: Store, w: Wijziging) {
  switch (w.soort) {
    case 'reis':
      return store.setJSON('reis', w.reis);
    case 'plaats':
      return store.setJSON(`plaatsen/${w.plaats.id}`, w.plaats);
    case 'plaatsWeg': {
      await store.delete(`plaatsen/${w.id}`);
      const { blobs } = await store.list({ prefix: `stemmen/${w.id}/` });
      return Promise.all(blobs.map(({ key }) => store.delete(key)));
    }
    case 'naam':
      return store.setJSON(`namen/${w.lid}`, w.naam);
    case 'stem': {
      const sleutel = `stemmen/${w.locatie}/${w.lid satisfies Gezinslid}`;
      return w.voor ? store.setJSON(sleutel, true) : store.delete(sleutel);
    }
    case 'route':
      return store.setJSON(`routes/${w.route}`, { stops: w.stops, door: w.door });
  }
}

export default async (req: Request, context: Context) => {
  const store = opslag(context);
  if (req.method === 'GET') {
    return Response.json(await lees(store), { headers: { 'cache-control': 'no-store' } });
  }
  const wijziging = leesWijziging(await req.json().catch(() => null));
  if (!wijziging) return Response.json({ fout: 'Ongeldige wijziging' }, { status: 400 });
  await bewaar(store, wijziging);
  return new Response(null, { status: 204 });
};

export const config: Config = { path: '/api/planner', method: ['GET', 'POST'] };
