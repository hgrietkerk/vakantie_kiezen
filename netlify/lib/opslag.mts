import { getStore, type Store } from '@netlify/blobs';
import type { Context } from '@netlify/functions';
import { EERSTE_GEZIN, EERSTE_VAKANTIE, type Gezin } from '../../src/lib/gezinnen';
import type { Limiet, Limieten, Verbruik } from '../../src/lib/appbeheer';
import { LIMIET, type Betaalwijze } from '../../src/lib/opslag';

const open = (name: string) => getStore({ name, consistency: 'strong' });

/** Productie en previews krijgen elk eigen stores, zodat testen geen echte keuzes raakt. */
function basisnaam(context: Context) {
  const omgeving = context.deploy?.context ?? 'dev';
  return omgeving === 'production' ? 'vakantieplanner' : `vakantieplanner-${omgeving.replace(/[^\w-]/g, '-')}`.slice(0, 44);
}

/** Gezinnen, codes en vakanties. */
export const gezinsopslag = (context: Context): Store => open(`${basisnaam(context)}-gezinnen`);

/**
 * Elke vakantie heeft een eigen store. De eerste gebruikt de store van voordat er meer
 * vakanties waren, zodat die gegevens nooit verplaatst hoefden te worden.
 */
export const vakantieopslag = (context: Context, id: string): Store =>
  open(id === EERSTE_VAKANTIE ? basisnaam(context) : `${basisnaam(context)}-v-${id}`);

/** Waar instellingen voor alle gezinnen samen staan. */
export const algemeneOpslag = (context: Context): Store => open(basisnaam(context));

/** De eigen sleutel heet bewust geen ANTHROPIC_API_KEY: dan zet Netlify de AI Gateway uit. */
export const eigenSleutel = () => Netlify.env.get('CLAUDE_API_KEY') || undefined;

/** Zonder keuze gaat het uitzoeken met de eigen sleutel, als die er is. */
export async function leesBetaalwijze(context: Context): Promise<Betaalwijze> {
  if (!eigenSleutel()) return 'netlify';
  return (await algemeneOpslag(context).get('betaalwijze', { type: 'json' })) === 'netlify' ? 'netlify' : 'eigen';
}

/** De ingestelde maxima, of de standaard. */
export async function leesLimieten(context: Context): Promise<Limieten> {
  return { ...LIMIET, ...((await gezinsopslag(context).get('limieten', { type: 'json' })) as Partial<Limieten> | null) };
}
export const bewaarLimiet = async (context: Context, betaalwijze: Betaalwijze, limiet: Limiet) =>
  gezinsopslag(context).setJSON('limieten', { ...(await leesLimieten(context)), [betaalwijze]: limiet });

/** Gedeeld door alle omgevingen, want die gebruiken hetzelfde tegoed. */
const teller = (betaalwijze: Betaalwijze) => open(betaalwijze === 'eigen' ? 'vakantieplanner-verbruik-eigen' : 'vakantieplanner-verbruik');
const meter = () => open('vakantieplanner-kosten');

interface Meting {
  /** Verzoeken aan de API; bij één plaats kunnen dat er meer zijn. */
  aanvragen: number;
  /** Schatting in dollars. */
  kosten: number;
}

export const bewaarMeting = (betaalwijze: Betaalwijze, meting: Meting) =>
  meter().setJSON(`${betaalwijze}/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}`, meting);

export async function leesVerbruik(betaalwijze: Betaalwijze): Promise<Verbruik> {
  const vandaag = new Date().toISOString().slice(0, 10);
  const store = meter();
  const [beurten, metingen] = await Promise.all([teller(betaalwijze).list(), store.list({ prefix: `${betaalwijze}/${maand()}-` })]);
  const lijst = (await Promise.all(metingen.blobs.map(({ key }) => store.get(key, { type: 'json' }) as Promise<Meting | null>))).filter((m) => m !== null);
  const perMaand = new Map<string, number>();
  for (const { key } of beurten.blobs) perMaand.set(key.slice(0, 7), (perMaand.get(key.slice(0, 7)) ?? 0) + 1);
  return {
    vandaag: beurten.blobs.filter(({ key }) => key.startsWith(`${vandaag}/`)).length,
    maand: perMaand.get(maand()) ?? 0,
    gemeten: lijst.length,
    aanvragen: lijst.reduce((n, m) => n + m.aanvragen, 0),
    kosten: lijst.reduce((n, m) => n + m.kosten, 0),
    eerder: [...perMaand].filter(([m]) => m !== maand()).sort((a, b) => b[0].localeCompare(a[0])).map(([m, aantal]) => ({ maand: m, aantal })),
  };
}

const gezinsteller = () => open('vakantieplanner-verbruik-gezinnen');
const maand = () => new Date().toISOString().slice(0, 7);

/** Hoeveel plaatsen een gezin met een eigen maximum deze maand liet uitzoeken. */
export async function gebruikt({ id }: Pick<Gezin, 'id'>): Promise<number | undefined> {
  if (id === EERSTE_GEZIN) return undefined;
  return (await gezinsteller().list({ prefix: `${id}/${maand()}/` })).blobs.length;
}

/** Reserveert een beurt uit het maximum van het gezin; geeft de sleutel, of null als het op is. */
async function neemGezinsbeurt({ id, max }: Pick<Gezin, 'id' | 'max'>): Promise<string | null> {
  const store = gezinsteller();
  const { blobs } = await store.list({ prefix: `${id}/${maand()}/` });
  const bezet = new Set(blobs.map(({ key }) => key));
  if (bezet.size >= max) return null;
  for (let beurt = 1; beurt <= max; beurt++) {
    const sleutel = `${id}/${maand()}/${beurt}`;
    if (bezet.has(sleutel)) continue;
    const { modified } = await store.setJSON(sleutel, true, { onlyIfNew: true });
    if (modified) return sleutel;
  }
  return null;
}

/**
 * Reserveert een beurt en geeft null, of zegt welk maximum is bereikt. De teller geldt voor alle
 * gezinnen en omgevingen samen, want ze delen hetzelfde tegoed, en apart per betaalwijze. Andere
 * gezinnen dan het eerste hebben daarnaast een eigen maximum.
 */
export async function neemBeurt(betaalwijze: Betaalwijze, gezin: Pick<Gezin, 'id' | 'max'>, limiet: Limiet): Promise<'dag' | 'maand' | 'gezin' | null> {
  if (gezin.id === EERSTE_GEZIN) return neemGedeeldeBeurt(betaalwijze, limiet);
  const beurt = await neemGezinsbeurt(gezin);
  if (!beurt) return 'gezin';
  const vol = await neemGedeeldeBeurt(betaalwijze, limiet);
  if (vol) await gezinsteller().delete(beurt);
  return vol;
}

async function neemGedeeldeBeurt(betaalwijze: Betaalwijze, limiet: Limiet): Promise<'dag' | 'maand' | null> {
  const store = teller(betaalwijze);
  const vandaag = new Date().toISOString().slice(0, 10);
  // Elke beurt van de maand staat onder zijn eigen dag.
  const { blobs } = await store.list({ prefix: vandaag.slice(0, 8) });
  if (blobs.length >= limiet.maand) return 'maand';
  for (let beurt = 1; beurt <= limiet.dag; beurt++) {
    const { modified } = await store.setJSON(`${vandaag}/${beurt}`, true, { onlyIfNew: true });
    if (modified) return null;
  }
  return 'dag';
}
