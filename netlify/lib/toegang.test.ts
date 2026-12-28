import type { Context } from '@netlify/functions';
import { beforeEach, expect, it, vi } from 'vitest';
import type { AppAntwoord } from '../../src/lib/appbeheer';
import type { Overzicht } from '../../src/lib/gezinnen';
import aanmeldApi from '../functions/aanmelden.mts';
import appApi from '../functions/appbeheer.mts';
import gezinApi from '../functions/gezin.mts';
import plannerApi from '../functions/planner.mts';

// Een nagebootste opslag, om te controleren wie waar bij kan.
const stores = vi.hoisted(() => new Map<string, Map<string, { waarde: string; etag: string }>>());
vi.mock('@netlify/blobs', () => ({
  getStore: ({ name }: { name: string }) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const s = stores.get(name)!;
    return {
      get: async (k: string, o?: { type: string }) => (s.has(k) ? (o ? JSON.parse(s.get(k)!.waarde) : s.get(k)!.waarde) : null),
      getWithMetadata: async (k: string) => (s.has(k) ? { data: JSON.parse(s.get(k)!.waarde), etag: s.get(k)!.etag } : null),
      setJSON: async (k: string, w: unknown, o: { onlyIfNew?: boolean; onlyIfMatch?: string } = {}) => {
        if ((o.onlyIfNew && s.has(k)) || (o.onlyIfMatch && s.get(k)?.etag !== o.onlyIfMatch)) return { modified: false };
        s.set(k, { waarde: JSON.stringify(w), etag: crypto.randomUUID() });
        return { modified: true };
      },
      delete: async (k: string) => void s.delete(k),
      list: async ({ prefix = '' }: { prefix?: string } = {}) => ({ blobs: [...s.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }),
    };
  },
}));
vi.stubGlobal('Netlify', { env: { get: () => undefined } });

const context = { deploy: { context: 'production' } } as Context;
const vraag = (api: typeof gezinApi, pad: string, { code, lid, bewijs, inhoud }: { code?: string; lid?: string; bewijs?: string; inhoud?: unknown } = {}) =>
  api(new Request(`https://x.test${pad}`, {
    method: inhoud ? 'POST' : 'GET',
    headers: { ...(code && { 'x-gezinscode': code }), ...(lid && { 'x-lid': lid }), ...(bewijs && { 'x-beheer': bewijs }) },
    body: inhoud ? JSON.stringify(inhoud) : undefined,
  }), context);
const doe = async (inhoud: unknown, wie: { code?: string; lid?: string; bewijs?: string }) => {
  const r = await vraag(gezinApi, '/api/gezin', { ...wie, inhoud });
  return { status: r.status, ...((await r.json()) as { overzicht: Overzicht; nieuw?: string }) };
};
const app = async (inhoud: unknown, wie: { code?: string; lid?: string; bewijs?: string }) => {
  const r = await vraag(appApi, '/api/appbeheer', { ...wie, inhoud });
  return { status: r.status, bewijs: ((await r.json()) as { bewijs?: string }).bewijs };
};
const meldAan = async (code: string) => {
  const r = await vraag(aanmeldApi, '/api/aanmelden', { inhoud: { code } });
  return { status: r.status, sleutel: ((await r.json()) as { sleutel?: string }).sleutel };
};
const lees = async (wie: { code?: string; lid?: string; bewijs?: string } = {}) => (await (await vraag(appApi, '/api/appbeheer', wie)).json()) as AppAntwoord;
/** Kiest een pincode en geeft het bewijs van aanmelden. */
const kiesPin = async () => (await app({ soort: 'pinNieuw', pin: '123456' }, { lid: 'A' })).bewijs!;
const REIS = { vertrek: '2027-05-01', speling: 1, dagen: 4, personen: 4 };
const PLAATS = { id: 'r1', naam: 'Peru', land: '', lat: 1, lon: 1, door: 'A' };

beforeEach(() => {
  stores.clear();
  const zet = (k: string, w: unknown) => [k, { waarde: JSON.stringify(w), etag: '1' }] as const;
  stores.set('vakantieplanner', new Map([
    zet('namen/A', 'Een'), zet('namen/B', 'Twee'), zet('plaatsen/r1', PLAATS), zet('stemmen/r1/A', true), zet('betaalwijze', 'eigen'),
  ]));
});

it('maakt van de bestaande gegevens de eerste vakantie', async () => {
  const o = (await (await vraag(gezinApi, '/api/gezin')).json()) as Overzicht;
  expect(o.gezin.leden.map((l) => l.naam)).toEqual(['Een', 'Twee', '', '']);
  expect(o.vakanties).toMatchObject([{ id: 'eerste', naam: 'Zomervakantie 2027', gebied: 'wereld', plaatsen: 1 }]);
  const p = await (await vraag(plannerApi, '/api/planner?vakantie=eerste')).json();
  expect(p).toMatchObject({ plaatsen: { r1: PLAATS }, stemmen: { r1: ['A'] } });
});

it('houdt gezinnen gescheiden', async () => {
  const bewijs = await kiesPin();
  expect((await doe({ soort: 'gezinNieuw', naam: 'Buren' }, { bewijs })).status).toBe(409);
  const eerste = (await doe({ soort: 'gezinCode', id: 'eerste' }, { bewijs })).overzicht.gezin;
  expect(eerste.code).toMatch(/^[A-Z]{3}[2-9]{2}$/);
  const code = eerste.sleutel!;
  expect(await meldAan(` ${eerste.code!.toLowerCase()} `)).toEqual({ status: 200, sleutel: code });
  // De korte code zelf geeft geen toegang, anders is die buiten het aanmelden om te raden.
  expect((await vraag(gezinApi, '/api/gezin', { code: eerste.code })).status).toBe(401);

  // Nu komt niemand er meer in zonder code.
  expect((await vraag(gezinApi, '/api/gezin')).status).toBe(401);
  expect((await vraag(plannerApi, '/api/planner?vakantie=eerste')).status).toBe(401);
  expect((await vraag(gezinApi, '/api/gezin', { code: 'FOUTECODE2' })).status).toBe(401);
  expect((await vraag(plannerApi, '/api/planner?vakantie=eerste', { code })).status).toBe(200);

  // Gezinnen beheren kan alleen met de pincode.
  expect((await doe({ soort: 'gezinNieuw', naam: 'Buren' }, { code, lid: 'A' })).status).toBe(403);
  const { nieuw } = await doe({ soort: 'gezinNieuw', naam: 'Buren' }, { code, bewijs });
  const beheer = await lees({ code, bewijs });
  const burenCode = beheer.stand === 'open' && beheer.gegevens.gezinnen.find((g) => g.id === nieuw)!.code;
  if (!burenCode) throw new Error('Geen code');
  expect(JSON.stringify(beheer)).not.toContain('sleutel"');
  const buren = (await meldAan(burenCode)).sleutel!;

  // Een bewijs van het eerste gezin helpt een ander gezin niet.
  const ander = { code: buren, lid: 'A', bewijs };
  expect((await (await vraag(gezinApi, '/api/gezin', ander)).json()) as Overzicht).toMatchObject({ hoofdgezin: false, vakanties: [], gebruikt: 0 });
  expect((await vraag(plannerApi, '/api/planner?vakantie=eerste', ander)).status).toBe(404);
  expect((await vraag(plannerApi, '/api/planner?vakantie=eerste', { ...ander, inhoud: { soort: 'plaatsWeg', ids: ['r1'] } })).status).toBe(404);
  expect((await vraag(appApi, '/api/appbeheer', ander)).status).toBe(403);
  for (const w of [{ soort: 'gezinCode', id: 'eerste' }, { soort: 'gezinMax', id: nieuw, max: 100 }, { soort: 'gezinWeg', id: 'eerste' }]) {
    expect((await doe(w, ander)).status).toBe(403);
  }
  expect((await doe({ soort: 'vakantieWeg', id: 'eerste' }, ander)).status).toBe(404);
  expect((await doe({ soort: 'vakantie', id: 'eerste', naam: 'x', gebied: 'europa', reis: REIS }, ander)).status).toBe(404);

  // Een eigen vakantie.
  const mei = (await doe({ soort: 'vakantie', naam: 'Mei', gebied: ['nl'], reis: REIS }, ander)).nieuw!;
  expect((await vraag(plannerApi, `/api/planner?vakantie=${mei}`, { ...ander, inhoud: { soort: 'plaats', plaats: PLAATS } })).status).toBe(204);
  expect((await app({ soort: 'betaalwijze', betaalwijze: 'netlify' }, ander)).status).toBe(403);
  expect((await vraag(plannerApi, `/api/planner?vakantie=${mei}`, { code, lid: 'A' })).status).toBe(404);

  // Weg is weg, en alleen dat gezin.
  expect((await doe({ soort: 'gezinWeg', id: nieuw }, { code, bewijs })).status).toBe(200);
  expect((await vraag(gezinApi, '/api/gezin', ander)).status).toBe(401);
  expect(stores.get(`vakantieplanner-v-${mei}`)!.size).toBe(0);
  expect(stores.get('vakantieplanner')!.has('plaatsen/r1')).toBe(true);
});

it('laat na een nieuwe code de oude niet meer toe', async () => {
  const bewijs = await kiesPin();
  const een = (await doe({ soort: 'gezinCode', id: 'eerste' }, { bewijs })).overzicht.gezin;
  const twee = (await doe({ soort: 'gezinCode', id: 'eerste' }, { code: een.sleutel, bewijs })).overzicht.gezin;
  expect((await vraag(gezinApi, '/api/gezin', { code: een.sleutel })).status).toBe(401);
  expect((await meldAan(een.code!)).status).toBe(422);
  expect((await vraag(gezinApi, '/api/gezin', { code: twee.sleutel })).status).toBe(200);
});

it('maakt van een oude lange code een sleutel met een korte code', async () => {
  await vraag(gezinApi, '/api/gezin');
  const store = stores.get('vakantieplanner-gezinnen')!;
  const oud = 'ABCDEFGH23';
  const gezin = JSON.parse(store.get('gezinnen/eerste')!.waarde);
  store.set('gezinnen/eerste', { waarde: JSON.stringify({ ...gezin, code: oud }), etag: '1' });
  store.set(`codes/${oud}`, { waarde: '"eerste"', etag: '1' });

  // Twee apparaten tegelijk: allebei blijven aangemeld en er komt één code.
  const [a, b] = await Promise.all([1, 2].map(async () => ((await (await vraag(gezinApi, '/api/gezin', { code: oud })).json()) as Overzicht).gezin));
  expect(a).toMatchObject({ sleutel: oud, code: b.code });
  expect(a.code).toMatch(/^[A-Z]{3}[2-9]{2}$/);
  expect([...store.keys()].filter((k) => k.startsWith('codes/')).sort()).toEqual([`codes/${a.code}`, `codes/${oud}`].sort());
  expect(await meldAan('abcde-fgh23')).toEqual({ status: 200, sleutel: oud });
});

it('sluit het aanmelden een uur na tien verkeerde codes', async () => {
  const { code, sleutel } = (await doe({ soort: 'gezinCode', id: 'eerste' }, { bewijs: await kiesPin() })).overzicht.gezin;
  for (let i = 0; i < 9; i++) expect((await meldAan('AAA11')).status).toBe(422);
  expect((await meldAan(code!)).status).toBe(200);
  expect((await meldAan('AAA11')).status).toBe(422);
  expect((await meldAan(code!)).status).toBe(429);
  // Wie al aangemeld was, merkt er niets van.
  expect((await vraag(gezinApi, '/api/gezin', { code: sleutel })).status).toBe(200);
  vi.useFakeTimers({ now: Date.now() + 61 * 60_000, toFake: ['Date'] });
  expect((await meldAan(code!)).status).toBe(200);
  vi.useRealTimers();
});

it('verwijdert de eerste vakantie zonder de betaalwijze, en maakt die niet opnieuw', async () => {
  expect((await doe({ soort: 'vakantieWeg', id: 'eerste' }, { lid: 'B' })).status).toBe(403);
  expect((await doe({ soort: 'vakantieWeg', id: 'eerste' }, { lid: 'A' })).overzicht.vakanties).toEqual([]);
  expect([...stores.get('vakantieplanner')!.keys()]).toEqual(['betaalwijze']);
  expect(((await (await vraag(gezinApi, '/api/gezin')).json()) as Overzicht).vakanties).toEqual([]);
});

it('laat alleen met de pincode bij het beheer van de app', async () => {
  expect(await lees()).toEqual({ stand: 'nieuw', naam: 'Een' });
  // De eerste pincode kiest de bovenste van het gezin, en maar één keer.
  expect((await app({ soort: 'pinNieuw', pin: '123456' }, { lid: 'B' })).status).toBe(403);
  const bewijs = await kiesPin();
  expect((await app({ soort: 'pinNieuw', pin: '999999' }, { lid: 'A' })).status).toBe(409);
  expect(JSON.stringify([...stores.get('vakantieplanner-gezinnen')!])).not.toContain('123456');

  // De gebruikersnaam blijft, ook als iemand de namen van het gezin wijzigt.
  await doe({ soort: 'gezin', naam: 'Wij', samenstelling: '', leden: [{ id: 'A', naam: 'Ander' }] }, {});
  expect(await lees({ lid: 'A' })).toEqual({ stand: 'pin', naam: 'Een' });
  expect(await lees({ bewijs })).toMatchObject({ stand: 'open', naam: 'Een' });

  const limiet = { soort: 'limiet', betaalwijze: 'netlify', limiet: { dag: 3, maand: 12 } };
  for (const vals of [undefined, 'x', `${Date.now() + 1e9}.${bewijs.split('.')[1]}`]) {
    expect((await app(limiet, { lid: 'A', bewijs: vals })).status).toBe(403);
  }
  expect((await app(limiet, { bewijs })).status).toBe(200);
  expect(await lees({ bewijs })).toMatchObject({ gegevens: { limieten: { netlify: { dag: 3, maand: 12 }, eigen: { dag: 25, maand: 100 } } } });

  // Een nieuwe pincode maakt oude aanmeldingen ongeldig.
  const wijzig = { soort: 'pinWijzig', pin: '123456', nieuw: '654321' };
  expect((await app(wijzig, {})).status).toBe(403);
  const later = (await app(wijzig, { bewijs })).bewijs!;
  expect(await lees({ bewijs })).toMatchObject({ stand: 'pin' });
  expect(await lees({ bewijs: later })).toMatchObject({ stand: 'open' });
});

it('gaat na vijf verkeerde pincodes een kwartier dicht', async () => {
  await kiesPin();
  const meld = async (pin: string) => (await app({ soort: 'aanmelden', pin }, {})).status;
  for (const status of [422, 422, 422, 422, 429, 429]) expect(await meld('000000')).toBe(status);
  expect(await meld('123456')).toBe(429);
  vi.useFakeTimers({ now: Date.now() + 16 * 60_000, toFake: ['Date'] });
  expect(await meld('000000')).toBe(422);
  expect(await meld('123456')).toBe(200);
  vi.useRealTimers();
});

it('telt per betaalwijze wat er is uitgezocht en gemeten', async () => {
  const bewijs = await kiesPin();
  const maand = new Date().toISOString().slice(0, 7);
  const zet = (store: string, k: string, w: unknown) => stores.set(store, (stores.get(store) ?? new Map()).set(k, { waarde: JSON.stringify(w), etag: '1' }));
  zet('vakantieplanner-verbruik-eigen', `${new Date().toISOString().slice(0, 10)}/1`, true);
  zet('vakantieplanner-verbruik-eigen', '2020-03-01/1', true);
  zet('vakantieplanner-verbruik-eigen', '2020-03-09/1', true);
  zet('vakantieplanner-kosten', `eigen/${maand}-01/x`, { aanvragen: 2, kosten: 0.5 });
  zet('vakantieplanner-kosten', 'eigen/2020-03-01/x', { aanvragen: 9, kosten: 9 });
  expect(await lees({ bewijs })).toMatchObject({ gegevens: { verbruik: {
    eigen: { vandaag: 1, maand: 1, gemeten: 1, aanvragen: 2, kosten: 0.5, eerder: [{ maand: '2020-03', aantal: 2 }] },
    netlify: { vandaag: 0, maand: 0, gemeten: 0, eerder: [] },
  } } });
});
