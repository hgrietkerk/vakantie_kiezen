import type { Context } from '@netlify/functions';
import { beforeEach, expect, it, vi } from 'vitest';
import type { GezinRegel, Overzicht } from '../../src/lib/gezinnen';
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
const vraag = (api: typeof gezinApi, pad: string, { code, lid, inhoud }: { code?: string; lid?: string; inhoud?: unknown } = {}) =>
  api(new Request(`https://x.test${pad}`, {
    method: inhoud ? 'POST' : 'GET',
    headers: { ...(code && { 'x-gezinscode': code }), ...(lid && { 'x-lid': lid }) },
    body: inhoud ? JSON.stringify(inhoud) : undefined,
  }), context);
const doe = async (inhoud: unknown, wie: { code?: string; lid?: string }) => {
  const r = await vraag(gezinApi, '/api/gezin', { ...wie, inhoud });
  return { status: r.status, ...((await r.json()) as { overzicht: Overzicht; nieuw?: string }) };
};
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
  expect((await doe({ soort: 'gezinNieuw', naam: 'Buren' }, { lid: 'A' })).status).toBe(409);
  const code = (await doe({ soort: 'gezinCode', id: 'eerste' }, { lid: 'A' })).overzicht.gezin.code!;
  expect(code).toMatch(/^[A-Z2-9]{10}$/);

  // Nu komt niemand er meer in zonder code.
  expect((await vraag(gezinApi, '/api/gezin')).status).toBe(401);
  expect((await vraag(plannerApi, '/api/planner?vakantie=eerste')).status).toBe(401);
  expect((await vraag(gezinApi, '/api/gezin', { code: 'FOUTECODE2' })).status).toBe(401);
  expect((await vraag(plannerApi, '/api/planner?vakantie=eerste', { code })).status).toBe(200);

  // Alleen de bovenste van het eerste gezin beheert gezinnen.
  expect((await doe({ soort: 'gezinNieuw', naam: 'Buren' }, { code, lid: 'B' })).status).toBe(403);
  const { nieuw } = await doe({ soort: 'gezinNieuw', naam: 'Buren' }, { code, lid: 'A' });
  const lijst = (await (await vraag(gezinApi, '/api/gezin?gezinnen', { code, lid: 'A' })).json()) as GezinRegel[];
  const buren = lijst.find((g) => g.id === nieuw)!.code!;

  const ander = { code: buren, lid: 'A' };
  expect((await (await vraag(gezinApi, '/api/gezin', ander)).json()) as Overzicht).toMatchObject({ hoofdgezin: false, vakanties: [], gebruikt: 0 });
  expect((await vraag(plannerApi, '/api/planner?vakantie=eerste', ander)).status).toBe(404);
  expect((await vraag(plannerApi, '/api/planner?vakantie=eerste', { ...ander, inhoud: { soort: 'plaatsWeg', ids: ['r1'] } })).status).toBe(404);
  expect((await vraag(gezinApi, '/api/gezin?gezinnen', ander)).status).toBe(403);
  for (const w of [{ soort: 'gezinCode', id: 'eerste' }, { soort: 'gezinMax', id: nieuw, max: 100 }, { soort: 'gezinWeg', id: 'eerste' }]) {
    expect((await doe(w, ander)).status).toBe(403);
  }
  expect((await doe({ soort: 'vakantieWeg', id: 'eerste' }, ander)).status).toBe(404);
  expect((await doe({ soort: 'vakantie', id: 'eerste', naam: 'x', gebied: 'europa', reis: REIS }, ander)).status).toBe(404);

  // Een eigen vakantie, en de betaalwijze blijft van het eerste gezin.
  const mei = (await doe({ soort: 'vakantie', naam: 'Mei', gebied: ['nl'], reis: REIS }, ander)).nieuw!;
  expect((await vraag(plannerApi, `/api/planner?vakantie=${mei}`, { ...ander, inhoud: { soort: 'plaats', plaats: PLAATS } })).status).toBe(204);
  expect((await vraag(plannerApi, `/api/planner?vakantie=${mei}`, { ...ander, inhoud: { soort: 'betaalwijze', betaalwijze: 'netlify' } })).status).toBe(403);
  expect((await vraag(plannerApi, `/api/planner?vakantie=${mei}`, { code, lid: 'A' })).status).toBe(404);

  // Weg is weg, en alleen dat gezin.
  expect((await doe({ soort: 'gezinWeg', id: nieuw }, { code, lid: 'A' })).status).toBe(200);
  expect((await vraag(gezinApi, '/api/gezin', ander)).status).toBe(401);
  expect(stores.get(`vakantieplanner-v-${mei}`)!.size).toBe(0);
  expect(stores.get('vakantieplanner')!.has('plaatsen/r1')).toBe(true);
});

it('laat na een nieuwe code de oude niet meer toe', async () => {
  const een = (await doe({ soort: 'gezinCode', id: 'eerste' }, { lid: 'A' })).overzicht.gezin.code!;
  const twee = (await doe({ soort: 'gezinCode', id: 'eerste' }, { code: een, lid: 'A' })).overzicht.gezin.code!;
  expect((await vraag(gezinApi, '/api/gezin', { code: een })).status).toBe(401);
  expect((await vraag(gezinApi, '/api/gezin', { code: twee })).status).toBe(200);
});

it('verwijdert de eerste vakantie zonder de betaalwijze, en maakt die niet opnieuw', async () => {
  expect((await doe({ soort: 'vakantieWeg', id: 'eerste' }, { lid: 'B' })).status).toBe(403);
  expect((await doe({ soort: 'vakantieWeg', id: 'eerste' }, { lid: 'A' })).overzicht.vakanties).toEqual([]);
  expect([...stores.get('vakantieplanner')!.keys()]).toEqual(['betaalwijze']);
  expect(((await (await vraag(gezinApi, '/api/gezin')).json()) as Overzicht).vakanties).toEqual([]);
});
