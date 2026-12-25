import { describe, expect, it } from 'vitest';
import type { Stop } from '../data/types';
import { kiesKanten, maakLijnen, maakPassend, maakPinnen, plaatsIconen, planRoute, routeStatus, verplaats } from './route';

const cr = [['San José', 1], ['La Fortuna', 4], ['Monteverde', 3], ['Santa Teresa', 6], ['Uvita', 4]].map(([naam, n]) => ({
  naam: String(naam), wat: '', nachten: Number(n), aanZee: false,
  lat: 10, lon: -84, vervoer: 'auto' as const,
}));
const nachten = (stops: Stop[]) => stops.map((s) => s.nachten);

describe('planRoute', () => {
  it('rekent de dagen per stop uit', () => {
    const { lijst, laatsteDag } = planRoute(cr);
    expect(lijst.map((s) => s.dagen)).toEqual([
      'Dag 1', 'Dag 2 t/m 5', 'Dag 6 t/m 8', 'Dag 9 t/m 14', 'Dag 15 t/m 18',
    ]);
    expect(laatsteDag).toBe(19);
  });
});

describe('maakPassend', () => {
  it('vult vrije dagen bij de kortste stops, niet bij aankomst', () => {
    expect(nachten(maakPassend(cr, 21))).toEqual([1, 5, 4, 6, 4]);
  });
  it('kort de langste stops in als de reis korter wordt', () => {
    expect(planRoute(maakPassend(cr, 14)).laatsteDag).toBe(14);
  });
  it('houdt minstens een nacht per stop', () => {
    expect(nachten(maakPassend(cr, 3))).toEqual([1, 1, 1, 1, 1]);
  });
  it('laat de invoer ongemoeid', () => {
    maakPassend(cr, 21);
    expect(nachten(cr)).toEqual([1, 4, 3, 6, 4]);
  });
});

it('beschrijft de status', () => {
  expect(routeStatus(2)).toBe('Nog 2 dagen vrij');
  expect(routeStatus(-1)).toBe('1 dag te veel');
  expect(routeStatus(0)).toBe('De route past precies');
});

it('verplaatst een stop, maar niet voorbij de randen', () => {
  expect(verplaats(cr, 1, 0)[0].naam).toBe('La Fortuna');
  expect(verplaats(cr, 0, -1)).toBe(cr);
});

const stop = (naam: string, lat: number, lon: number, vervoer: Stop['vervoer'], nachten = 2): Stop => ({ naam, wat: '', nachten, aanZee: false, lat, lon, vervoer });

it('laat het vervoer op zijn plek in de volgorde', () => {
  const stops = [stop('A', 0, 0, 'vliegtuig'), stop('B', 1, 1, 'trein')];
  expect(verplaats(stops, 1, 0).map((s) => [s.naam, s.vervoer])).toEqual([['B', 'vliegtuig'], ['A', 'trein']]);
});

it('voegt een plaats waar je terugkomt samen tot één pin', () => {
  const rondje = [stop('A', 0, 0, 'vliegtuig', 4), stop('B', 10, 10, 'trein', 3), stop('A', 0, 0, 'bus', 2)];
  expect(maakPinnen(rondje).map((p) => [p.naam, p.nrs, p.dagen])).toEqual([['A', [1, 3], 6], ['B', [2], 3]]);
  const [heen, terug] = maakLijnen(rondje);
  expect([heen.vervoer, terug.vervoer]).toEqual(['trein', 'bus']);
  expect(heen.icoon[0]).toBeCloseTo(4.2);
  expect(terug.icoon[0]).toBeCloseTo(5.8);
});

it('gaat over de datumgrens langs de korte kant', () => {
  const [lijn] = maakLijnen([stop('Fiji', -18, 178, 'vliegtuig'), stop('Samoa', -13.8, -172, 'vliegtuig')]);
  expect(lijn.naar[0]).toBe(188);
});

it('zet labels waar ruimte is', () => {
  const kaart = { b: 400, h: 400 };
  const kanten = (...a: Parameters<typeof kiesKanten>) => kiesKanten(...a).map((k) => k.kant);
  expect(kanten([{ x: 200, y: 200, breedte: 90 }], kaart)).toEqual(['rechts']);
  expect(kanten([{ x: 380, y: 200, breedte: 90 }], kaart)).toEqual(['links']);
  expect(kanten([{ x: 200, y: 200, breedte: 90 }], kaart, [{ x: 210, y: 150, b: 100, h: 100 }])).toEqual(['links']);
  expect(kanten([{ x: 200, y: 200, breedte: 90 }, { x: 250, y: 200, breedte: 90 }], kaart)).toEqual(['links', 'rechts']);
});

it('zet iconen vrij van de pinnen en van elkaar', () => {
  const lijn = (x: number) => ({ van: { x: 0, y: 0 }, naar: { x, y: 0 }, icoon: { x: x * 0.42, y: 0 } });
  const pinnen = (x: number) => [{ x: 0, y: 0, nrs: 1 }, { x, y: 0, nrs: 1 }];
  expect(plaatsIconen([lijn(100)], pinnen(100))).toEqual([[0, 0]]);
  expect(plaatsIconen([lijn(32), lijn(32)], pinnen(32))).toEqual([[0, 32], [0, -32]]);
  // Een label halverwege: verderop op de lijn is plek.
  expect(plaatsIconen([lijn(200)], pinnen(200), [{ x: 60, y: -22, b: 60, h: 44 }])).toEqual([[64, 0]]);
  expect(plaatsIconen([lijn(32), lijn(32), lijn(32)], pinnen(32))[2]).toBeNull();
});
