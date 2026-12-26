import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { neemBeurt } from './opslag.mts';

const sleutels = vi.hoisted(() => new Set<string>());
vi.mock('@netlify/blobs', () => ({
  getStore: ({ name }: { name: string }) => ({
    list: async ({ prefix }: { prefix: string }) => ({ blobs: [...sleutels].filter((s) => s.startsWith(`${name}:${prefix}`)) }),
    setJSON: async (sleutel: string) => ({ modified: !sleutels.has(`${name}:${sleutel}`) && !!sleutels.add(`${name}:${sleutel}`) }),
  }),
}));

beforeEach(() => {
  sleutels.clear();
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

const neem = async (dag: string, keer: number) => {
  vi.setSystemTime(`${dag}T12:00:00Z`);
  const uit = [];
  for (let i = 0; i < keer; i++) uit.push(await neemBeurt('netlify'));
  return uit;
};

it('begrenst het uitzoeken per dag en per maand', async () => {
  expect(await neem('2027-01-01', 11)).toEqual([...Array(10).fill(null), 'dag']);
  expect(await neem('2027-01-02', 10)).toEqual(Array(10).fill(null));
  expect(await neem('2027-01-30', 6)).toEqual([...Array(5).fill(null), 'maand']);
  expect(await neemBeurt('eigen')).toBe(null);
  expect(await neem('2027-02-01', 1)).toEqual([null]);
});
