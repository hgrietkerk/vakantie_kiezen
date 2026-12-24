import { expect, it } from 'vitest';
import { leesPlek, type Resultaat } from './plaatsen';

const fortuna: Resultaat = {
  osm_type: 'relation', osm_id: 6362231, category: 'boundary', addresstype: 'village', name: 'La Fortuna',
  lat: '10.47', lon: '-84.64', address: { county: 'San Carlos', state: 'Alajuela', country: 'Costa Rica' },
  boundingbox: ['10.3', '10.5', '-84.7', '-84.5'],
};

it('leest een plaats met land en streek', () => {
  expect(leesPlek(fortuna)).toEqual({
    id: 'r6362231', naam: 'La Fortuna', land: 'Costa Rica', streek: 'Alajuela',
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
