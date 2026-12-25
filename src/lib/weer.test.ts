import { expect, it } from 'vitest';
import { vatSamen, weerPeriodes, weerZin, type Weer } from './weer';

it('neemt de laatste vijf jaren die helemaal voorbij zijn', () => {
  const reis = { vertrek: '2027-07-10', dagen: 21 };
  const jaren = (nu: string) => weerPeriodes(reis, Date.parse(nu)).map((p) => p.van.slice(0, 4));
  expect(weerPeriodes(reis, Date.parse('2026-12-24'))[0]).toEqual({ van: '2026-07-10', tot: '2026-07-30' });
  expect(jaren('2026-12-24')).toEqual(['2026', '2025', '2024', '2023', '2022']);
  expect(jaren('2027-07-20')).toEqual(['2026', '2025', '2024', '2023', '2022']);
});

it('kan over de jaarwisseling heen', () => {
  expect(weerPeriodes({ vertrek: '2027-12-20', dagen: 21 }, Date.parse('2026-12-24'))[0]).toEqual({ van: '2025-12-20', tot: '2026-01-09' });
});

const dagen = (max: (number | null)[], regen: (number | null)[]) => ({
  temperature_2m_mean: [20, 22], temperature_2m_max: max, temperature_2m_min: [15, 17], apparent_temperature_max: [30, 32],
  relative_humidity_2m_mean: [60, 80], sunshine_duration: [36000, 18000], daylight_duration: [54000, 54000], precipitation_sum: regen,
});

it('middelt over de jaren en rekent regendagen om naar de reis', () => {
  const w = vatSamen([dagen([24, 26], [0, 5]), dagen([28, null], [0.5, null])], [0, 0.1, 0.5, 3, null, 0, 0, 0, 0], 21)!;
  expect(w).toMatchObject({ gemiddeld: 21, overdag: 26, nacht: 16, vocht: 70, zon: 7.5, daglicht: 15 });
  expect(w.regenUren).toBe(6);
  expect(w.regendagen).toBeCloseTo(7);
  expect(w.regenMm).toBeCloseTo((5.5 / 3) * 21);
});

it('geeft niets zonder metingen', () => {
  expect(vatSamen([dagen([null, null], [0, 0])], [0], 21)).toBeNull();
});

it('vat het weer samen in een zin', () => {
  const hanoi: Weer = { gemiddeld: 29, overdag: 33, nacht: 26, gevoel: 40, vocht: 83, zon: 9.5, daglicht: 13.2, regendagen: 15, regenMm: 236, regenUren: 6.24 };
  expect(weerZin(hanoi, 21)).toBe('Het is er warm en zonnig, maar wel in een natte tijd, met gemiddeld 6,2 uur regen per dag en een hoge luchtvochtigheid.');
  expect(weerZin({ ...hanoi, vocht: 35, regendagen: 1, regenUren: 0.1 }, 21)).toBe('Het is er warm en zonnig, met bijna geen regen en droge lucht.');
  expect(weerZin({ ...hanoi, overdag: 22, vocht: 65, zon: 6, regendagen: 7, regenUren: 2 }, 21)).toBe('Het is er aangenaam en wisselend bewolkt, met af en toe een bui (gemiddeld 2 uur regen per dag).');
  expect(weerZin({ ...hanoi, overdag: 8, zon: 2, regenUren: 5 }, 21)).toBe('Het is er fris en vaak bewolkt, in een natte tijd, met gemiddeld 5 uur regen per dag.');
});
