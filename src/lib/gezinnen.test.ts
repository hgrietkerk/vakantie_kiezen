import { expect, it } from 'vitest';
import { isBeheerder, leesCode, leesGezinsWijziging, volgendeLetter, werkLedenBij } from './gezinnen';

const REIS = { vertrek: '2027-05-01', speling: 1, dagen: 4, personen: 4 };

it.each([
  { soort: 'gezin', naam: 'Buren', samenstelling: '', leden: [{ id: 'A', naam: 'Test' }, { id: 'E', naam: '' }] },
  { soort: 'vakantie', naam: 'Mei 2027', gebied: ['nl', 'be'], reis: REIS },
  { soort: 'vakantie', id: 'eerste', naam: 'Zomer', gebied: 'wereld', reis: REIS },
  { soort: 'vakantieWeg', id: 'eerste' },
  { soort: 'gezinNieuw', naam: 'Buren' },
  { soort: 'gezinMax', id: 'abcd1234', max: 0 },
])('laat een geldige $soort door', (w) => expect(leesGezinsWijziging(w)).toEqual(w));

it.each([
  { soort: 'gezin', naam: ' ', samenstelling: '', leden: [{ id: 'A', naam: '' }] },
  { soort: 'gezin', naam: 'x', samenstelling: '', leden: [] },
  { soort: 'gezin', naam: 'x', samenstelling: '', leden: [{ id: 'A', naam: '' }, { id: 'A', naam: '' }] },
  { soort: 'vakantie', naam: 'Mei', gebied: ['xx'], reis: REIS },
  { soort: 'vakantie', naam: 'Mei', gebied: 'europa', reis: { ...REIS, vertrek: '' } },
  { soort: 'vakantieWeg', id: '../eerste' },
  { soort: 'gezinMax', id: 'abcd1234', max: 101 },
])('weigert %j', (w) => expect(leesGezinsWijziging(w)).toBeNull());

it('houdt de letter van wie weggaat bezet', () => {
  const oud = [{ id: 'A', naam: 'Een' }, { id: 'B', naam: 'Twee' }];
  const leden = werkLedenBij(oud, [{ id: 'A', naam: 'Een' }, { id: 'C', naam: 'Drie' }]);
  expect(leden).toEqual([{ id: 'A', naam: 'Een' }, { id: 'B', naam: 'Twee', weg: true }, { id: 'C', naam: 'Drie' }]);
  expect(volgendeLetter(leden.map((l) => l.id))).toBe('D');
  expect(volgendeLetter(['Z'])).toBeNull();
  // De beheerder blijft staan.
  expect(werkLedenBij(oud, [{ id: 'B', naam: 'Twee' }])).toEqual(oud);
  expect(isBeheerder({ leden }, 'A')).toBe(true);
  expect(isBeheerder({ leden }, 'C')).toBe(false);
  expect(isBeheerder({ leden }, null)).toBe(false);
});

it('leest een code zoals mensen die typen', () => expect(leesCode(' abcde-fgh23 ')).toBe('ABCDEFGH23'));
