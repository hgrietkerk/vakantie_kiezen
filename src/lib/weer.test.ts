import { expect, it } from 'vitest';
import { vatSamen, weerPeriodes } from './weer';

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
  const w = vatSamen([dagen([24, 26], [0, 5]), dagen([28, null], [0.5, null])], 21)!;
  expect(w).toMatchObject({ gemiddeld: 21, overdag: 26, nacht: 16, vocht: 70, zon: 7.5, daglicht: 15 });
  expect(w.regendagen).toBeCloseTo(7);
  expect(w.regenMm).toBeCloseTo((5.5 / 3) * 21);
});

it('geeft niets zonder metingen', () => {
  expect(vatSamen([dagen([null, null], [0, 0])], 21)).toBeNull();
});
