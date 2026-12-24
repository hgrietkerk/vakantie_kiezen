import type { Gezinslid, Plaats, Reis, Stop } from '../data/types';
import type { Uitslag, Uitzoekstand } from './uitslag';

// Gedeeld door de app en de Netlify-functie: wat er wordt opgeslagen en welke
// wijzigingen zijn toegestaan. Importeer hier geen afbeeldingen of React.

export const STANDAARD_REIS: Reis = { vertrek: '2027-07-10', speling: 2, dagen: 21, personen: 4 };

export const GEZIN: Gezinslid[] = ['A', 'B', 'C', 'D'];
export const LOCATIE_IDS = ['sl', 'vn', 'za', 'ba', 'cr'];
export const ROUTE_IDS = ['cr', 'sl', 'ba'];

/** Alles wat het gezin heeft vastgelegd. Wat ontbreekt, is nog niet gekozen. */
export interface Opslag {
  reis?: Reis;
  namen: Partial<Record<Gezinslid, string>>;
  stemmen: Record<string, Gezinslid[]>;
  /** Plaatsen die het gezin zelf heeft toegevoegd. */
  plaatsen: Record<string, Plaats>;
  /** Plaatsen waar Claude mee bezig is of die mislukten. */
  uitzoeken: Record<string, Uitzoekstand>;
  uitslagen: Record<string, Uitslag>;
  routes: Record<string, { stops: Stop[]; door: Gezinslid }>;
}

export type Wijziging =
  | { soort: 'reis'; reis: Reis }
  | { soort: 'plaats'; plaats: Plaats }
  | { soort: 'plaatsWeg'; id: string }
  | { soort: 'uitzoeken'; id: string }
  | { soort: 'naam'; lid: Gezinslid; naam: string }
  | { soort: 'stem'; locatie: string; lid: Gezinslid; voor: boolean }
  | { soort: 'route'; route: string; stops: Stop[]; door: Gezinslid };

export const LEEG: Opslag = { namen: {}, stemmen: {}, plaatsen: {}, uitzoeken: {}, uitslagen: {}, routes: {} };

export function pasToe(o: Opslag, w: Wijziging): Opslag {
  switch (w.soort) {
    case 'reis':
      return { ...o, reis: w.reis };
    case 'plaats':
      return { ...o, plaatsen: { ...o.plaatsen, [w.plaats.id]: w.plaats } };
    case 'plaatsWeg': {
      const { [w.id]: _plaats, ...plaatsen } = o.plaatsen;
      const { [w.id]: _stemmen, ...stemmen } = o.stemmen;
      const { [w.id]: _stand, ...uitzoeken } = o.uitzoeken;
      const { [w.id]: _uitslag, ...uitslagen } = o.uitslagen;
      return { ...o, plaatsen, stemmen, uitzoeken, uitslagen };
    }
    case 'uitzoeken':
      return { ...o, uitzoeken: { ...o.uitzoeken, [w.id]: { stand: 'bezig', sinds: new Date().toISOString() } } };
    case 'naam':
      return { ...o, namen: { ...o.namen, [w.lid]: w.naam } };
    case 'stem': {
      const anderen = (o.stemmen[w.locatie] ?? []).filter((lid) => lid !== w.lid);
      return { ...o, stemmen: { ...o.stemmen, [w.locatie]: w.voor ? [...anderen, w.lid].sort() : anderen } };
    }
    case 'route':
      return { ...o, routes: { ...o.routes, [w.route]: { stops: w.stops, door: w.door } } };
  }
}

type Onbekend = Record<string, unknown>;
const isObject = (x: unknown): x is Onbekend => typeof x === 'object' && x !== null && !Array.isArray(x);
const isTekst = (x: unknown, max: number): x is string => typeof x === 'string' && x.length <= max;
const isGetal = (x: unknown, min: number, max: number): x is number =>
  typeof x === 'number' && x >= min && x <= max;
const isGeheel = (x: unknown, min: number, max: number): x is number => Number.isInteger(x) && isGetal(x, min, max);
const isLid = (x: unknown): x is Gezinslid => GEZIN.includes(x as Gezinslid);
const isDatum = (x: unknown): x is string =>
  typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x));

/** Eigen plaatsen heten naar hun nummer in OpenStreetMap, zoals r287667. */
const isPlaatsId = (x: unknown): x is string => typeof x === 'string' && /^[nwr]\d{1,15}$/.test(x);

function leesPlaats(x: unknown): Plaats | null {
  if (!isObject(x)) return null;
  const { id, naam, land, lat, lon, door } = x;
  return isPlaatsId(id) && isTekst(naam, 100) && naam !== '' && isTekst(land, 100) &&
    isGetal(lat, -90, 90) && isGetal(lon, -180, 180) && isLid(door)
    ? { id, naam, land, lat, lon, door }
    : null;
}

function leesStop(x: unknown): Stop | null {
  if (!isObject(x)) return null;
  const { naam, wat, nachten, x: links, y: boven, aanZee } = x;
  return isTekst(naam, 100) && isTekst(wat, 300) && isGeheel(nachten, 1, 99) &&
    isGetal(links, 0, 100) && isGetal(boven, 0, 100) && typeof aanZee === 'boolean'
    ? { naam, wat, nachten, x: links, y: boven, aanZee }
    : null;
}

/** Controleert invoer van buiten en laat onbekende velden weg; null als iets niet klopt. */
export function leesWijziging(x: unknown): Wijziging | null {
  if (!isObject(x)) return null;
  switch (x.soort) {
    case 'reis': {
      if (!isObject(x.reis)) return null;
      const { vertrek, speling, dagen, personen } = x.reis;
      return isDatum(vertrek) && isGeheel(speling, 0, 3) && isGeheel(dagen, 3, 42) && isGeheel(personen, 1, 9)
        ? { soort: 'reis', reis: { vertrek, speling, dagen, personen } }
        : null;
    }
    case 'plaats': {
      const plaats = leesPlaats(x.plaats);
      return plaats && { soort: 'plaats', plaats };
    }
    case 'plaatsWeg':
    case 'uitzoeken':
      return isPlaatsId(x.id) ? { soort: x.soort, id: x.id } : null;
    case 'naam':
      return isLid(x.lid) && isTekst(x.naam, 30) ? { soort: 'naam', lid: x.lid, naam: x.naam.trim() } : null;
    case 'stem':
      return (LOCATIE_IDS.includes(x.locatie as string) || isPlaatsId(x.locatie)) && isLid(x.lid) && typeof x.voor === 'boolean'
        ? { soort: 'stem', locatie: x.locatie as string, lid: x.lid, voor: x.voor }
        : null;
    case 'route': {
      if (!ROUTE_IDS.includes(x.route as string) || !isLid(x.door) || !Array.isArray(x.stops)) return null;
      if (!x.stops.length || x.stops.length > 40) return null;
      const stops = x.stops.map(leesStop);
      return stops.every((s) => s !== null)
        ? { soort: 'route', route: x.route as string, stops, door: x.door }
        : null;
    }
    default:
      return null;
  }
}
