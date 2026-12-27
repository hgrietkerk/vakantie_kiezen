import type { Config, Context } from '@netlify/functions';
import {
  EERSTE_GEZIN, isBeheerder, leesGezinsWijziging, MAX_GEZINNEN, MAX_VAKANTIES, STANDAARD_MAX, werkLedenBij,
  type Gezin, type GezinRegel, type GezinsWijziging, type Overzicht, type Vakantie,
} from '../../src/lib/gezinnen';
import { leesGezin, leesToegang, leesVakanties, metReis, nieuwId, vernieuwCode, verwijderVakantie, wijzigGezin } from '../lib/gezinnen.mts';
import { gebruikt, gezinsopslag, vakantieopslag } from '../lib/opslag.mts';

const json = (inhoud: unknown, status = 200) => Response.json(inhoud, { status, headers: { 'cache-control': 'no-store' } });
const weiger = (fout: string, status: number) => json({ fout }, status);

async function overzicht(context: Context, gezin: Gezin): Promise<Overzicht> {
  const [vakanties, aantal] = await Promise.all([
    leesVakanties(context, gezin.id).then((lijst) => Promise.all(lijst.map((v) => metReis(context, v)))),
    gebruikt(gezin),
  ]);
  vakanties.sort((a, b) => a.reis.vertrek.localeCompare(b.reis.vertrek) || a.naam.localeCompare(b.naam, 'nl'));
  return { gezin, hoofdgezin: gezin.id === EERSTE_GEZIN, gebruikt: aantal, vakanties };
}

async function alleGezinnen(context: Context): Promise<GezinRegel[]> {
  const store = gezinsopslag(context);
  const { blobs } = await store.list({ prefix: 'gezinnen/' });
  const lijst = await Promise.all(
    blobs.map(async ({ key }): Promise<GezinRegel | null> => {
      const gezin = await leesGezin(store, key.split('/')[1]);
      if (!gezin) return null;
      const [aantal, vakanties] = await Promise.all([gebruikt(gezin), leesVakanties(context, gezin.id)]);
      return { ...gezin, hoofdgezin: gezin.id === EERSTE_GEZIN, gebruikt: aantal, vakanties: vakanties.map((v) => v.naam) };
    }),
  );
  return lijst.filter((g) => g !== null)
    .sort((a, b) => Number(b.hoofdgezin) - Number(a.hoofdgezin) || a.naam.localeCompare(b.naam, 'nl'));
}

const ALLEEN_HOOFD: GezinsWijziging['soort'][] = ['gezinNieuw', 'gezinMax', 'gezinCode', 'gezinWeg'];

/** Voert de wijziging uit; geeft een fout terug, of het id van wat er nieuw is. */
async function voerUit(context: Context, gezin: Gezin, w: GezinsWijziging): Promise<Response | string | undefined> {
  const store = gezinsopslag(context);
  switch (w.soort) {
    case 'gezin':
      await wijzigGezin(store, gezin.id, (g) => ({ ...g, naam: w.naam, samenstelling: w.samenstelling, leden: werkLedenBij(g.leden, w.leden) }));
      return;
    case 'vakantie': {
      const { blobs } = await store.list({ prefix: `vakanties/${gezin.id}/` });
      if (w.id ? !blobs.some(({ key }) => key === `vakanties/${gezin.id}/${w.id}`) : blobs.length >= MAX_VAKANTIES) {
        return w.id ? weiger('Onbekende vakantie', 404) : weiger('Te veel vakanties', 409);
      }
      const vakantie: Vakantie = { id: w.id ?? nieuwId(), naam: w.naam, gebied: w.gebied };
      await vakantieopslag(context, vakantie.id).setJSON('reis', w.reis);
      await store.setJSON(`vakanties/${gezin.id}/${vakantie.id}`, vakantie);
      return w.id ? undefined : vakantie.id;
    }
    case 'vakantieWeg':
      if (!(await store.get(`vakanties/${gezin.id}/${w.id}`))) return weiger('Onbekende vakantie', 404);
      await verwijderVakantie(context, gezin.id, w.id);
      return;
    case 'gezinNieuw': {
      // Zonder eigen code zou het andere gezin zonder code bij het eerste gezin uitkomen.
      if (!gezin.code) return weiger('Maak eerst een code voor het eigen gezin', 409);
      if ((await store.list({ prefix: 'gezinnen/' })).blobs.length >= MAX_GEZINNEN) return weiger('Te veel gezinnen', 409);
      const id = nieuwId();
      await store.setJSON(`gezinnen/${id}`, { id, naam: w.naam, leden: [{ id: 'A', naam: '' }], samenstelling: '', max: STANDAARD_MAX } satisfies Gezin);
      await vernieuwCode(store, id);
      return id;
    }
    case 'gezinMax':
      return (await wijzigGezin(store, w.id, (g) => ({ ...g, max: w.max }))) ? undefined : weiger('Onbekend gezin', 404);
    case 'gezinCode':
      return (await vernieuwCode(store, w.id)) ? undefined : weiger('Onbekend gezin', 404);
    case 'gezinWeg': {
      const weg = w.id !== EERSTE_GEZIN && (await leesGezin(store, w.id));
      if (!weg) return weiger('Onbekend gezin', 404);
      // Eerst de code, zodat niemand er tijdens het verwijderen nog in kan.
      if (weg.code) await store.delete(`codes/${weg.code}`);
      for (const v of await leesVakanties(context, w.id)) await verwijderVakantie(context, w.id, v.id);
      await store.delete(`gezinnen/${w.id}`);
      return;
    }
  }
}

export default async (req: Request, context: Context) => {
  const gezin = await leesToegang(req, context);
  if (!gezin) return weiger('Gezinscode nodig', 401);
  // De code bewijst het gezin. Wie van het gezin het is, zegt het apparaat zelf.
  const beheerder = isBeheerder(gezin, req.headers.get('x-lid'));
  const hoofdbeheerder = beheerder && gezin.id === EERSTE_GEZIN;

  if (req.method === 'GET') {
    if (!new URL(req.url).searchParams.has('gezinnen')) return json(await overzicht(context, gezin));
    return hoofdbeheerder ? json(await alleGezinnen(context)) : weiger('Alleen voor de beheerder', 403);
  }
  const w = leesGezinsWijziging(await req.json().catch(() => null));
  if (!w) return weiger('Ongeldige wijziging', 400);
  if (ALLEEN_HOOFD.includes(w.soort) && !hoofdbeheerder) return weiger('Alleen voor de beheerder', 403);
  if (w.soort === 'vakantieWeg' && !beheerder) return weiger('Alleen voor de beheerder', 403);
  const uit = await voerUit(context, gezin, w);
  if (uit instanceof Response) return uit;
  const nu = await leesGezin(gezinsopslag(context), gezin.id);
  return json({ overzicht: await overzicht(context, nu ?? gezin), nieuw: uit });
};

export const config: Config = { path: '/api/gezin', method: ['GET', 'POST'] };
