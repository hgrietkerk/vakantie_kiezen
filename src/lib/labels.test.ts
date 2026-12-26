import { expect, it } from 'vitest';
import { lijnNaar, schikLabels, schikPassend, type Labelpunt } from './labels';

const KAART = { b: 1280, h: 620 };
const punt = (x: number, y: number): Labelpunt => ({ x, y, b: 120, h: 56 });

function overlappen(punten: Labelpunt[], plekken: { dx: number; dy: number }[]) {
  const vak = punten.map((p, i) => ({ x: p.x + plekken[i].dx, y: p.y + plekken[i].dy }));
  return vak.flatMap((a, i) => vak.slice(i + 1).filter((b) => Math.abs(a.x - b.x) < 120 && Math.abs(a.y - b.y) < 56)).length;
}

it('zet een los label recht boven het punt', () => {
  const [plek] = schikLabels([punt(600, 300)], [], KAART);
  expect(plek.dx).toBeCloseTo(0);
  expect(plek.dy).toBeCloseTo(-28 - 14);
  expect(lijnNaar(plek, 120, 56)).toEqual({ x: 0, y: -14 });
});

it('zet op de telefoon een los label op het punt', () => {
  expect(schikLabels([punt(200, 100)], [], KAART, true)).toEqual([{ dx: 0, dy: 0 }]);
});

it('laat labels van buurlanden en van een volle streek elkaar niet overlappen', () => {
  const buren = [punt(400, 350), punt(424, 390)];
  expect(overlappen(buren, schikLabels(buren, [], KAART))).toBe(0);
  const streek = Array.from({ length: 16 }, (_, i) => punt(600 + (i % 4) * 25, 250 + Math.floor(i / 4) * 20));
  expect(overlappen(streek, schikLabels(streek, [], KAART))).toBe(0);
  const gelijk = [punt(500, 300), punt(500, 300)];
  expect(overlappen(gelijk, schikLabels(gelijk, [], KAART))).toBe(0);
});

it('blijft binnen de kaart en weg van de knoppen', () => {
  const [boven, knop] = schikLabels([punt(600, 20), punt(1150, 560)], [{ x: 1200, y: 500, b: 50, h: 90 }], KAART);
  expect(20 + boven.dy - 28).toBeGreaterThanOrEqual(0);
  expect(1150 + knop.dx + 60).toBeLessThanOrEqual(1200);
});

it('laat labels weg die op een kleine kaart echt niet passen', () => {
  const vol = Array.from({ length: 12 }, (_, i) => punt(120 + (i % 4) * 20, 100 + Math.floor(i / 4) * 20));
  const kaart = { b: 320, h: 300 };
  const plekken = schikPassend(vol, [], kaart, []);
  const over = vol.flatMap((p, i) => (plekken[i] ? [{ p, plek: plekken[i] }] : []));
  expect(over.length).toBeGreaterThan(2);
  expect(over.length).toBeLessThan(12);
  expect(overlappen(over.map((o) => o.p), over.map((o) => o.plek))).toBe(0);
  expect(schikPassend([punt(600, 300)], [], KAART, [])).toEqual(schikLabels([punt(600, 300)], [], KAART));
});
