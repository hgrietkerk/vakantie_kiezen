import type { Stop } from '../data/types';
import { dagenTekst } from './tekst';

export interface GeplandeStop extends Stop {
  nr: number;
  dagen: string;
}

/** Nummert de stops en rekent uit op welke dagen ze vallen. */
export function planRoute(stops: Stop[]) {
  let dag = 1;
  const lijst: GeplandeStop[] = stops.map((s, i) => {
    const van = dag;
    dag += s.nachten;
    return { ...s, nr: i + 1, dagen: s.nachten > 1 ? `Dag ${van} t/m ${dag - 1}` : `Dag ${van}` };
  });
  return { lijst, laatsteDag: dag };
}

export function routeStatus(over: number, past = 'De route past precies') {
  if (over > 0) return `Nog ${dagenTekst(over)} vrij`;
  if (over < 0) return `${dagenTekst(-over)} te veel`;
  return past;
}

/**
 * Verdeelt vrije nachten over de kortste stops (niet de aankomstplaats) en
 * haalt nachten die te veel zijn weg bij de langste stops.
 */
export function maakPassend(stops: Stop[], reisdagen: number): Stop[] {
  const nieuw = stops.map((s) => ({ ...s }));
  let over = reisdagen - planRoute(stops).laatsteDag;
  while (over < 0) {
    const langste = nieuw.reduce((a, b) => (b.nachten > a.nachten ? b : a));
    if (langste.nachten < 2) break;
    langste.nachten--;
    over++;
  }
  const uitbreidbaar = nieuw.length > 1 ? nieuw.slice(1) : nieuw;
  while (over > 0) {
    uitbreidbaar.reduce((a, b) => (b.nachten < a.nachten ? b : a)).nachten++;
    over--;
  }
  return nieuw;
}

export function verplaats(stops: Stop[], van: number, naar: number): Stop[] {
  if (naar < 0 || naar >= stops.length) return stops;
  const nieuw = [...stops];
  [nieuw[van], nieuw[naar]] = [nieuw[naar], nieuw[van]];
  return nieuw;
}
