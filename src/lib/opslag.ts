import type { Bereik, Gezinslid, Niveau, Plaats, PostId, Reis, Stop, Vervoermiddel } from '../data/types';
import { NIVEAUS, type Uitslag, type Uitzoekstand, type Zoekvraag } from './uitslag';

// Gedeeld door de app en de Netlify-functie: wat er wordt opgeslagen en welke
// wijzigingen zijn toegestaan. Importeer hier geen afbeeldingen of React.

export const STANDAARD_REIS: Reis = { vertrek: '2027-07-10', speling: 2, dagen: 21, personen: 4 };

export const GEZIN: Gezinslid[] = ['A', 'B', 'C', 'D'];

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
  /** Hoe eenvoudig of luxe het gezin een kostenpost wil, per plaats. */
  niveaus: Record<string, Partial<Record<PostId, Niveau>>>;
  /** Rekent alle plaatsen op dit niveau door, in plaats van met de keuzes per plaats. */
  vergelijk?: Niveau;
  /** Namen van de activiteiten die het gezin wil doen, per plaats. */
  activiteiten: Record<string, string[]>;
  routes: Record<string, { stops: Stop[]; door: Gezinslid }>;
  /** Waar het uitzoeken van wordt betaald. */
  betaalwijze?: Betaalwijze;
  /** Of er een eigen API-sleutel is ingesteld. */
  eigenSleutel?: boolean;
}

/** Netlify-tegoed, of rechtstreeks met een eigen API-sleutel. */
export type Betaalwijze = 'netlify' | 'eigen';

/** Zoveel plaatsen mag het gezin per betaalwijze laten uitzoeken. Elke keer kost geld. */
export const LIMIET: Record<Betaalwijze, { dag: number; maand: number }> = {
  netlify: { dag: 10, maand: 25 },
  eigen: { dag: 25, maand: 100 },
};

export type Wijziging =
  | { soort: 'reis'; reis: Reis }
  | { soort: 'plaats'; plaats: Plaats }
  | { soort: 'plaatsWeg'; ids: string[] }
  | ({ soort: 'uitzoeken'; id: string } & Zoekvraag)
  | { soort: 'niveau'; id: string; post: PostId; niveau: Niveau }
  /** null: weer met de keuzes per plaats. */
  | { soort: 'vergelijk'; niveau: Niveau | null }
  | { soort: 'activiteit'; id: string; naam: string; kies: boolean }
  | { soort: 'naam'; lid: Gezinslid; naam: string }
  | { soort: 'stem'; locatie: string; lid: Gezinslid; voor: boolean }
  | { soort: 'route'; route: string; stops: Stop[]; door: Gezinslid }
  /** Terug naar de route uit het onderzoek. */
  | { soort: 'routeWeg'; route: string }
  | { soort: 'betaalwijze'; betaalwijze: Betaalwijze };

export const LEEG: Opslag = { namen: {}, stemmen: {}, plaatsen: {}, uitzoeken: {}, uitslagen: {}, niveaus: {}, activiteiten: {}, routes: {} };

export function pasToe(o: Opslag, w: Wijziging): Opslag {
  switch (w.soort) {
    case 'reis':
      return { ...o, reis: w.reis };
    case 'betaalwijze':
      return { ...o, betaalwijze: w.betaalwijze };
    case 'plaats':
      return { ...o, plaatsen: { ...o.plaatsen, [w.plaats.id]: w.plaats } };
    case 'plaatsWeg': {
      const zonder = <T>(lijst: Record<string, T>) =>
        Object.fromEntries(Object.entries(lijst).filter(([id]) => !w.ids.includes(id)));
      return {
        ...o,
        plaatsen: zonder(o.plaatsen), stemmen: zonder(o.stemmen), uitzoeken: zonder(o.uitzoeken),
        uitslagen: zonder(o.uitslagen), niveaus: zonder(o.niveaus), activiteiten: zonder(o.activiteiten), routes: zonder(o.routes),
      };
    }
    case 'uitzoeken':
      return { ...o, uitzoeken: { ...o.uitzoeken, [w.id]: { stand: 'bezig', sinds: new Date().toISOString(), bereik: w.bereik, langs: w.langs, wens: w.wens } } };
    case 'niveau':
      return { ...o, niveaus: { ...o.niveaus, [w.id]: { ...o.niveaus[w.id], [w.post]: w.niveau } } };
    case 'vergelijk':
      return { ...o, vergelijk: w.niveau ?? undefined };
    case 'activiteit': {
      const andere = (o.activiteiten[w.id] ?? []).filter((naam) => naam !== w.naam);
      return { ...o, activiteiten: { ...o.activiteiten, [w.id]: w.kies ? [...andere, w.naam] : andere } };
    }
    case 'naam':
      return { ...o, namen: { ...o.namen, [w.lid]: w.naam } };
    case 'stem': {
      const anderen = (o.stemmen[w.locatie] ?? []).filter((lid) => lid !== w.lid);
      return { ...o, stemmen: { ...o.stemmen, [w.locatie]: w.voor ? [...anderen, w.lid].sort() : anderen } };
    }
    case 'route':
      return { ...o, routes: { ...o.routes, [w.route]: { stops: w.stops, door: w.door } } };
    case 'routeWeg': {
      const { [w.route]: _route, ...routes } = o.routes;
      return { ...o, routes };
    }
  }
}

type Onbekend = Record<string, unknown>;
const isObject = (x: unknown): x is Onbekend => typeof x === 'object' && x !== null && !Array.isArray(x);
const isTekst = (x: unknown, max: number): x is string => typeof x === 'string' && x.length <= max;
const isGetal = (x: unknown, min: number, max: number): x is number =>
  typeof x === 'number' && x >= min && x <= max;
const isGeheel = (x: unknown, min: number, max: number): x is number => Number.isInteger(x) && isGetal(x, min, max);
const isLid = (x: unknown): x is Gezinslid => GEZIN.includes(x as Gezinslid);
const isBereik = (x: unknown): x is Bereik => x === 'stad' || x === 'regio' || x === 'land';
const POSTEN: PostId[] = ['vlucht', 'binnenlands', 'overnachten', 'vervoer', 'eten'];
const isPost = (x: unknown): x is PostId => POSTEN.includes(x as PostId);
const isNiveau = (x: unknown): x is Niveau => NIVEAUS.includes(x as Niveau);
export const MAX_LANGS = 300;
export const VERVOER: Vervoermiddel[] = ['auto', 'trein', 'bus', 'boot', 'vliegtuig'];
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

export function leesStop(x: unknown): Stop | null {
  if (!isObject(x)) return null;
  const { naam, wat, nachten, aanZee, lat, lon, vervoer } = x;
  return isTekst(naam, 100) && naam !== '' && isTekst(wat, 300) && isGeheel(nachten, 1, 99) && typeof aanZee === 'boolean' &&
    isGetal(lat, -90, 90) && isGetal(lon, -180, 180) && VERVOER.includes(vervoer as Vervoermiddel)
    ? { naam, wat, nachten, aanZee, lat, lon, vervoer: vervoer as Vervoermiddel }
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
      return Array.isArray(x.ids) && x.ids.length > 0 && x.ids.length <= 200 && x.ids.every(isPlaatsId)
        ? { soort: 'plaatsWeg', ids: x.ids }
        : null;
    case 'uitzoeken':
      if (!isPlaatsId(x.id) || !isBereik(x.bereik)) return null;
      if (![x.langs, x.wens].every((t) => t === undefined || isTekst(t, MAX_LANGS))) return null;
      return {
        soort: 'uitzoeken', id: x.id, bereik: x.bereik,
        ...(x.langs !== undefined && { langs: x.langs as string }),
        ...(x.wens !== undefined && { wens: x.wens as string }),
      };
    case 'niveau':
      return isPlaatsId(x.id) && isPost(x.post) && isNiveau(x.niveau)
        ? { soort: 'niveau', id: x.id, post: x.post, niveau: x.niveau }
        : null;
    case 'vergelijk':
      return x.niveau === null || isNiveau(x.niveau) ? { soort: 'vergelijk', niveau: x.niveau } : null;
    case 'activiteit':
      return isPlaatsId(x.id) && isTekst(x.naam, 100) && x.naam !== '' && typeof x.kies === 'boolean'
        ? { soort: 'activiteit', id: x.id, naam: x.naam, kies: x.kies }
        : null;
    case 'naam':
      return isLid(x.lid) && isTekst(x.naam, 30) ? { soort: 'naam', lid: x.lid, naam: x.naam.trim() } : null;
    case 'stem':
      return isPlaatsId(x.locatie) && isLid(x.lid) && typeof x.voor === 'boolean'
        ? { soort: 'stem', locatie: x.locatie, lid: x.lid, voor: x.voor }
        : null;
    case 'route': {
      if (!isPlaatsId(x.route) || !isLid(x.door) || !Array.isArray(x.stops)) return null;
      if (!x.stops.length || x.stops.length > 40) return null;
      const stops = x.stops.map(leesStop);
      return stops.every((s) => s !== null)
        ? { soort: 'route', route: x.route, stops, door: x.door }
        : null;
    }
    case 'routeWeg':
      return isPlaatsId(x.route) ? { soort: 'routeWeg', route: x.route } : null;
    case 'betaalwijze':
      return x.betaalwijze === 'netlify' || x.betaalwijze === 'eigen' ? { soort: 'betaalwijze', betaalwijze: x.betaalwijze } : null;
    default:
      return null;
  }
}
