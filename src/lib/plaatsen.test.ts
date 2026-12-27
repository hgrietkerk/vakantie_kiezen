import { afterEach, expect, it, vi } from 'vitest';
import { hernoemd, leesPlek, metLabel, type Resultaat } from './plaatsen';

const fortuna: Resultaat = {
  osm_type: 'relation', osm_id: 6362231, category: 'boundary', addresstype: 'village', name: 'La Fortuna',
  lat: '10.47', lon: '-84.64', address: { county: 'San Carlos', state: 'Alajuela', country: 'Costa Rica', country_code: 'cr' },
  boundingbox: ['10.3', '10.5', '-84.7', '-84.5'],
};

afterEach(() => vi.unstubAllGlobals());

it('leest een plaats met land en streek', () => {
  expect(leesPlek(fortuna)).toEqual({
    id: 'r6362231', naam: 'La Fortuna', land: 'Costa Rica', streek: 'Alajuela', landcode: 'cr',
    lat: 10.47, lon: -84.64, vak: [-84.7, 10.3, -84.5, 10.5],
  });
});

it('geeft een land geen land', () => {
  const land = leesPlek({ ...fortuna, name: 'Costa Rica', addresstype: 'country', address: { country: 'Costa Rica' } });
  expect(land).toMatchObject({ naam: 'Costa Rica', land: '', streek: '' });
});

it('slaat straten en plekken zonder naam over', () => {
  expect(leesPlek({ ...fortuna, category: 'highway' })).toBeNull();
  expect(leesPlek({ ...fortuna, name: '' })).toBeNull();
});

const wijk: Resultaat = {
  ...fortuna, osm_id: 19331651, addresstype: 'suburb', name: 'Phường Hoàn Kiếm',
  address: { suburb: 'Phường Hoàn Kiếm', city: 'Hanoi', country: 'Vietnam' },
};

it('noemt de stad en niet de wijk', () => {
  expect(leesPlek(wijk)).toMatchObject({ naam: 'Hanoi', land: 'Vietnam', streek: '' });
});

it('neemt de naam van de kaart over', () => {
  const gemeente = leesPlek({ ...fortuna, addresstype: 'municipality', name: 'Polokwane Local Municipality', address: { state: 'Limpopo', country: 'Zuid-Afrika' } })!;
  expect(metLabel(gemeente, { id: 'n1', naam: 'Polokwane', lat: -23.9, lon: 29.4 })).toMatchObject({
    id: 'n1', naam: 'Polokwane', streek: 'Limpopo', land: 'Zuid-Afrika', lat: -23.9, lon: 29.4,
  });
});

it('maakt van een plaats het hele land als die de naam van het land krijgt', async () => {
  const turkije: Resultaat = { ...fortuna, name: 'Turkije', addresstype: 'country', lat: '39', lon: '35', address: { country: 'Turkije' } };
  vi.stubGlobal('fetch', async () => Response.json([turkije]));
  expect(await hernoemd({ land: 'Turkije' }, ' turkije ')).toEqual({ naam: 'Turkije', land: '', lat: 39, lon: 35 });
  expect(await hernoemd({ land: 'Turkije' }, ' Rondje Turkije ')).toEqual({ naam: 'Rondje Turkije' });
  expect(await hernoemd({ land: '' }, 'Klein-Azië')).toEqual({ naam: 'Klein-Azië' });
});
