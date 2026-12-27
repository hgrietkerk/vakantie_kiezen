import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LIMIET, type Betaalwijze } from '../../src/lib/opslag';
import { gebruikt, neemBeurt as neemBeurtMet } from './opslag.mts';

const sleutels = vi.hoisted(() => new Set<string>());
vi.mock('@netlify/blobs', () => ({
  getStore: ({ name }: { name: string }) => ({
    list: async ({ prefix }: { prefix: string }) => ({ blobs: [...sleutels].filter((s) => s.startsWith(`${name}:${prefix}`)).map((s) => ({ key: s.slice(name.length + 1) })) }),
    setJSON: async (sleutel: string) => ({ modified: !sleutels.has(`${name}:${sleutel}`) && !!sleutels.add(`${name}:${sleutel}`) }),
    delete: async (sleutel: string) => void sleutels.delete(`${name}:${sleutel}`),
  }),
}));

beforeEach(() => {
  sleutels.clear();
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

const neemBeurt = (wijze: Betaalwijze, gezin: { id: string; max: number }, limiet = LIMIET[wijze]) => neemBeurtMet(wijze, gezin, limiet);
const eerste = { id: 'eerste', max: 0 };
const neem = async (dag: string, keer: number) => {
  vi.setSystemTime(`${dag}T12:00:00Z`);
  const uit = [];
  for (let i = 0; i < keer; i++) uit.push(await neemBeurt('netlify', eerste));
  return uit;
};

it('begrenst het uitzoeken per dag en per maand', async () => {
  expect(await neem('2027-01-01', 11)).toEqual([...Array(10).fill(null), 'dag']);
  expect(await neem('2027-01-02', 10)).toEqual(Array(10).fill(null));
  expect(await neem('2027-01-30', 6)).toEqual([...Array(5).fill(null), 'maand']);
  expect(await neemBeurt('eigen', eerste)).toBe(null);
  expect(await neem('2027-02-01', 1)).toEqual([null]);
});

it('geeft andere gezinnen een eigen maximum per maand', async () => {
  vi.setSystemTime('2027-01-01T12:00:00Z');
  const ander = { id: 'buren', max: 2 };
  expect([await neemBeurt('eigen', ander), await neemBeurt('eigen', ander), await neemBeurt('eigen', ander)]).toEqual([null, null, 'gezin']);
  expect(await gebruikt(ander)).toBe(2);
  expect(await neemBeurt('eigen', { id: 'neven', max: 0 })).toBe('gezin');
  expect(await neemBeurt('eigen', eerste)).toBe(null);
  // Is het gezamenlijke maximum op, dan kost dat het gezin geen beurt.
  await neem('2027-02-01', 10);
  expect(await neemBeurt('netlify', ander)).toBe('dag');
  expect(await gebruikt(ander)).toBe(0);
});

it('houdt zich aan een ingesteld maximum', async () => {
  vi.setSystemTime('2027-01-01T12:00:00Z');
  const krap = { dag: 1, maand: 5 };
  expect(await neemBeurt('eigen', eerste, krap)).toBe(null);
  expect(await neemBeurt('eigen', eerste, krap)).toBe('dag');
  expect(await neemBeurt('eigen', eerste, { dag: 5, maand: 1 })).toBe('maand');
});
