import type { Store } from '@netlify/blobs';
import type { Context } from '@netlify/functions';
import type { Reis } from '../../src/data/types';
import { EERSTE_GEZIN, EERSTE_VAKANTIE, isId, leesCode, STANDAARD_MAX, type Gezin, type GezinRegel, type Lid, type Vakantie } from '../../src/lib/gezinnen';
import { STANDAARD_REIS } from '../../src/lib/opslag';
import { algemeneOpslag, gebruikt, gezinsopslag, vakantieopslag } from './opslag.mts';

// In de store met gezinnen:
//   gezinnen/<gezin>             naam, leden, code, sleutel en maximum
//   codes/<code of sleutel>      het gezin dat erbij hoort
//   missers                      hoeveel verkeerde codes er het laatste uur zijn ingevuld
//   vakanties/<gezin>/<vakantie> naam en gebied
//   appbeheer                    de pincode, zie pincode.mts
//   limieten                     hoeveel er per betaalwijze uitgezocht mag worden

export const leesGezin = (store: Store, id: string) => store.get(`gezinnen/${id}`, { type: 'json' }) as Promise<Gezin | null>;

const TEKENS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
// Zonder klinkers, zodat er geen woorden ontstaan, en zonder tekens die op een cijfer lijken.
const LETTERS = 'BCDFGHJKMNPQRSTVWXYZ';
const CIJFERS = '23456789';
const willekeurig = (tekens: string, lengte: number) => {
  let uit = '';
  // Waarden boven het grootste veelvoud vallen af, anders komen de eerste tekens vaker voor.
  const grens = 256 - (256 % tekens.length);
  while (uit.length < lengte) {
    for (const b of crypto.getRandomValues(new Uint8Array(lengte))) if (b < grens && uit.length < lengte) uit += tekens[b % tekens.length];
  }
  return uit;
};
export const nieuwId = () => willekeurig('abcdefghijklmnopqrstuvwxyz0123456789', 10);

/** Legt een vrije korte code vast voor het gezin, bijvoorbeeld KRT47. */
async function reserveerCode(store: Store, id: string) {
  for (let poging = 0; poging < 10; poging++) {
    const code = willekeurig(LETTERS, 3) + willekeurig(CIJFERS, 2);
    const { modified } = await store.setJSON(`codes/${code}`, id, { onlyIfNew: true });
    if (modified) return code;
  }
  throw new Error('Geen vrije gezinscode gevonden');
}

/** Geeft een gezin een nieuwe code en sleutel; met de oude komt geen enkel apparaat er nog in. */
export async function vernieuwCode(store: Store, id: string) {
  const code = await reserveerCode(store, id);
  const sleutel = willekeurig(TEKENS, 24);
  await store.setJSON(`codes/${sleutel}`, id);
  let oud: (string | undefined)[] = [];
  const gelukt = await wijzigGezin(store, id, (g) => {
    oud = [g.code, g.sleutel];
    return { ...g, code, sleutel };
  });
  for (const k of gelukt ? oud : [code, sleutel]) if (k) await store.delete(`codes/${k}`);
  return gelukt;
}

/**
 * Voorheen was er één lange code, die ook op de apparaten staat. Die wordt de sleutel, zodat
 * iedereen aangemeld blijft; om door te geven komt er een korte code bij.
 */
async function metKorteCode(store: Store, gezin: Gezin): Promise<Gezin> {
  if (!gezin.code || gezin.sleutel) return gezin;
  const code = await reserveerCode(store, gezin.id);
  const na = await wijzigGezin(store, gezin.id, (g) => (g.sleutel || !g.code ? g : { ...g, code, sleutel: g.code }));
  if (na?.code !== code) await store.delete(`codes/${code}`);
  return na ?? gezin;
}

const zoekGezin = async (store: Store, code: string) => {
  const id = (await store.get(`codes/${code}`, { type: 'json' })) as string | null;
  const gezin = id && (await leesGezin(store, id));
  return gezin ? metKorteCode(store, gezin) : null;
};

const MAX_MISSERS = 10;
const VENSTER_MS = 3600_000;

/**
 * Wisselt de korte code in voor de sleutel van het gezin. Een korte code is te raden, dus na tien
 * fouten in een uur kan niemand zich aanmelden. Apparaten met een sleutel merken daar niets van.
 */
export async function meldGezinAan(store: Store, code: string): Promise<{ sleutel: string } | 'fout' | 'dicht'> {
  const gezin = await zoekGezin(store, code);
  const goed = gezin && (gezin.code === code || gezin.sleutel === code) ? gezin.sleutel : undefined;
  for (let poging = 0; poging < 5; poging++) {
    const nu = await store.getWithMetadata('missers', { type: 'json' });
    const vorige = nu?.data as { sinds: number; aantal: number } | undefined;
    const stand = vorige && vorige.sinds > Date.now() - VENSTER_MS ? vorige : { sinds: Date.now(), aantal: 0 };
    if (stand.aantal >= MAX_MISSERS) return 'dicht';
    // Pas antwoorden als de stand is bewaard, anders kan iemand er veel tegelijk proberen.
    const { modified } = await store.setJSON(
      'missers', goed ? stand : { ...stand, aantal: stand.aantal + 1 }, nu?.etag ? { onlyIfMatch: nu.etag } : { onlyIfNew: true },
    );
    if (modified) return goed ? { sleutel: goed } : 'fout';
  }
  return 'dicht';
}

/** Leest, wijzigt en bewaart een gezin. Was iemand anders net eerder, dan opnieuw. */
export async function wijzigGezin(store: Store, id: string, wijzig: (g: Gezin) => Gezin): Promise<Gezin | null> {
  for (let poging = 0; poging < 5; poging++) {
    const nu = await store.getWithMetadata(`gezinnen/${id}`, { type: 'json' });
    if (!nu?.etag) return null;
    const nieuw = wijzig(nu.data as Gezin);
    const { modified } = await store.setJSON(`gezinnen/${id}`, nieuw, { onlyIfMatch: nu.etag });
    if (modified) return nieuw;
  }
  throw new Error('Gezin bewaren is niet gelukt');
}

/** Maakt één keer het eerste gezin, met de namen en gegevens van voordat er meer gezinnen waren. */
async function eersteGezin(context: Context): Promise<Gezin> {
  const store = gezinsopslag(context);
  const al = await leesGezin(store, EERSTE_GEZIN);
  if (al) return al;
  const oud = algemeneOpslag(context);
  const leden = await Promise.all(
    ['A', 'B', 'C', 'D'].map(async (id): Promise<Lid> => ({ id, naam: ((await oud.get(`namen/${id}`, { type: 'json' })) as string | null) ?? '' })),
  );
  const gezin: Gezin = { id: EERSTE_GEZIN, naam: 'Ons gezin', leden, samenstelling: 'Gezin met tieners', max: STANDAARD_MAX };
  const vakantie: Vakantie = { id: EERSTE_VAKANTIE, naam: 'Zomervakantie 2027', gebied: 'wereld' };
  await store.setJSON(`vakanties/${EERSTE_GEZIN}/${EERSTE_VAKANTIE}`, vakantie, { onlyIfNew: true });
  await store.setJSON(`gezinnen/${EERSTE_GEZIN}`, gezin, { onlyIfNew: true });
  return (await leesGezin(store, EERSTE_GEZIN)) ?? gezin;
}

/**
 * Het gezin dat bij de sleutel in het verzoek hoort, of null. De korte code telt hier niet. Zolang het eerste gezin nog geen code
 * heeft, komt iedereen zonder code daar uit; andere gezinnen kunnen er dan nog niet zijn.
 */
export async function leesToegang(req: Request, context: Context): Promise<Gezin | null> {
  const sleutel = leesCode(req.headers.get('x-gezinscode'));
  if (!sleutel) {
    const eerste = await eersteGezin(context);
    return eerste.code ? null : eerste;
  }
  const gezin = await zoekGezin(gezinsopslag(context), sleutel);
  return gezin?.sleutel === sleutel ? gezin : null;
}

/** De vakantie uit het adres, alleen als die van dit gezin is. */
export async function leesVakantie(req: Request, context: Context, gezin: Gezin): Promise<Vakantie | null> {
  const id = new URL(req.url).searchParams.get('vakantie');
  return isId(id) ? ((await gezinsopslag(context).get(`vakanties/${gezin.id}/${id}`, { type: 'json' })) as Vakantie | null) : null;
}

export async function leesVakanties(context: Context, gezin: string): Promise<Vakantie[]> {
  const store = gezinsopslag(context);
  const { blobs } = await store.list({ prefix: `vakanties/${gezin}/` });
  const lijst = await Promise.all(blobs.map(({ key }) => store.get(key, { type: 'json' }) as Promise<Vakantie | null>));
  return lijst.filter((v) => v !== null);
}

/** Alle gezinnen, voor het beheer van de app. */
export async function alleGezinnen(context: Context): Promise<GezinRegel[]> {
  const store = gezinsopslag(context);
  const { blobs } = await store.list({ prefix: 'gezinnen/' });
  const lijst = await Promise.all(
    blobs.map(async ({ key }): Promise<GezinRegel | null> => {
      const ruw = await leesGezin(store, key.split('/')[1]);
      if (!ruw) return null;
      const { sleutel: _, ...gezin } = await metKorteCode(store, ruw);
      const [aantal, vakanties] = await Promise.all([gebruikt(gezin), leesVakanties(context, gezin.id)]);
      return { ...gezin, hoofdgezin: gezin.id === EERSTE_GEZIN, gebruikt: aantal, vakanties: vakanties.map((v) => v.naam) };
    }),
  );
  return lijst.filter((g) => g !== null)
    .sort((a, b) => Number(b.hoofdgezin) - Number(a.hoofdgezin) || a.naam.localeCompare(b.naam, 'nl'));
}

/** De reis en het aantal plaatsen, voor het overzicht. */
export async function metReis(context: Context, v: Vakantie) {
  const store = vakantieopslag(context, v.id);
  const [reis, { blobs }] = await Promise.all([store.get('reis', { type: 'json' }) as Promise<Reis | null>, store.list({ prefix: 'plaatsen/' })]);
  return { ...v, reis: reis ?? STANDAARD_REIS, plaatsen: blobs.filter(({ key }) => /^plaatsen\/[nwr]\d+$/.test(key)).length };
}

/** Verwijdert een vakantie met alles erin. De vakantie zelf gaat als laatste, zodat het na een storing opnieuw kan. */
export async function verwijderVakantie(context: Context, gezin: string, id: string) {
  const store = vakantieopslag(context, id);
  const { blobs } = await store.list();
  // In de store van de eerste vakantie staat ook iets dat voor iedereen geldt.
  await Promise.all(blobs.filter(({ key }) => key !== 'betaalwijze').map(({ key }) => store.delete(key)));
  await gezinsopslag(context).delete(`vakanties/${gezin}/${id}`);
}
