import { describe, expect, it } from 'vitest';
import { maakPassend, planRoute, routeStatus, verplaats } from './route';

const cr = [['San José', 1], ['La Fortuna', 4], ['Monteverde', 3], ['Santa Teresa', 6], ['Uvita', 4]].map(([naam, n]) => ({
  naam: String(naam), wat: '', nachten: Number(n), aanZee: false,
}));
const nachten = (stops: typeof cr) => stops.map((s) => s.nachten);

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
