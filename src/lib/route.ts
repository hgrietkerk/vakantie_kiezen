import type { Stop, Vervoermiddel } from '../data/types';
import { overlap, type Vak } from './labels';
import { nachtenTekst } from './tekst';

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

/** Leeg als de route precies past. */
export function routeStatus(over: number) {
  if (over > 0) return `Nog ${nachtenTekst(over)} vrij`;
  if (over < 0) return `${nachtenTekst(-over)} te veel`;
  return '';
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

const RAD = Math.PI / 180;

/** Afstand hemelsbreed in kilometers. */
function afstand(a: Stop, b: Stop) {
  const h = Math.sin(((b.lat - a.lat) * RAD) / 2) ** 2 +
    Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(((b.lon - a.lon) * RAD) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** Tot hoeveel kilometer hemelsbreed een rit zonder vliegtuig voor de hand ligt. */
const verste = (v: Vervoermiddel) => (v === 'trein' ? 900 : 500);

/**
 * Kiest het vervoer opnieuw als de volgorde verandert. Ritten die er al waren houden hun
 * vervoer, ook in omgekeerde richting. Bij een nieuwe rit bepaalt de afstand of het vliegen wordt.
 */
export function metVervoer(oud: Stop[], nieuw: Stop[]): Stop[] {
  const rit = (a: Stop, b: Stop) => [a.naam, b.naam].sort().join('|');
  const bekend = new Map(oud.slice(1).map((s, i) => [rit(oud[i], s), s.vervoer]));
  return nieuw.map((s, i) => {
    // De eerste stop blijft de aankomst.
    if (i === 0) return { ...s, vervoer: oud[0].vervoer };
    const over = s.vervoer === 'vliegtuig' ? 'auto' : s.vervoer;
    const vervoer = bekend.get(rit(nieuw[i - 1], s)) ?? (afstand(nieuw[i - 1], s) > verste(over) ? 'vliegtuig' : over);
    return { ...s, vervoer };
  });
}

/** Verwisselt stops. */
export function verplaats(stops: Stop[], van: number, naar: number): Stop[] {
  if (naar < 0 || naar >= stops.length) return stops;
  const nieuw = [...stops];
  [nieuw[van], nieuw[naar]] = [stops[naar], stops[van]];
  return metVervoer(stops, nieuw);
}

export interface Pin {
  naam: string;
  lat: number;
  lon: number;
  /** Meer nummers als het gezin er vaker slaapt. */
  nrs: number[];
  nachten: number;
}

export function maakPinnen(stops: Stop[]): Pin[] {
  const pinnen = new Map<string, Pin>();
  stops.forEach(({ naam, lat, lon, nachten }, i) => {
    const pin = pinnen.get(naam) ?? { naam, lat, lon, nrs: [], nachten: 0 };
    pin.nrs.push(i + 1);
    pin.nachten += nachten;
    pinnen.set(naam, pin);
  });
  return [...pinnen.values()];
}

/** Hoeveel verschillende plekken een route aandoet, en hoeveel nachten het gezin er gemiddeld slaapt. */
export function telLocaties(stops: Stop[]) {
  const pinnen = maakPinnen(stops);
  const nachten = pinnen.reduce((som, p) => som + p.nachten, 0);
  return { locaties: pinnen.length, gemiddeld: pinnen.length ? nachten / pinnen.length : 0 };
}

export interface Lijn {
  vervoer: Vervoermiddel;
  /** Lengte- en breedtegraad. */
  van: [number, number];
  naar: [number, number];
  /** Waar het vervoer op de lijn staat. */
  icoon: [number, number];
}

const mercator = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2));
const breedte = (y: number) => (2 * Math.atan(Math.exp(y)) - Math.PI / 2) / RAD;

/** Lijnen tussen de stops, langs de kortste kant van de wereld. */
export function maakLijnen(stops: Stop[]): Lijn[] {
  const pinnen = new Map(maakPinnen(stops).map((p) => [p.naam, p]));
  return stops.slice(1).flatMap((stop, i) => {
    const van = pinnen.get(stops[i].naam)!;
    const naar = pinnen.get(stop.naam)!;
    if (van === naar) return [];
    const lon = naar.lon + 360 * Math.round((van.lon - naar.lon) / 360);
    // Net voor het midden, zodat heen en terug over dezelfde lijn naast elkaar staan.
    const deel = 0.42;
    const y = mercator(van.lat) + deel * (mercator(naar.lat) - mercator(van.lat));
    return {
      vervoer: stop.vervoer,
      van: [van.lon, van.lat],
      naar: [lon, naar.lat],
      icoon: [van.lon + deel * (lon - van.lon), breedte(y)],
    };
  });
}

interface Pixel { x: number; y: number }

const PIN = 30;
/** Halve breedte van een pin; '1·8' is breder dan '2'. */
const halvePin = (nrs: number) => PIN / 2 + (nrs - 1) * 8;

export const pinVak = ({ x, y, nrs }: Pixel & { nrs: number }): Vak => ({ x: x - halvePin(nrs), y: y - PIN / 2, b: halvePin(nrs) * 2, h: PIN });

/** Duwt pinnen die over elkaar vallen net genoeg opzij om alle nummers te kunnen lezen. */
export function spreidPinnen<P extends Pixel & { nrs: number }>(pinnen: P[]): P[] {
  const uit = pinnen.map((p) => ({ ...p }));
  for (let ronde = 0; ronde < 100; ronde++) {
    let geschoven = false;
    uit.forEach((p, i) => {
      for (const q of uit.slice(i + 1)) {
        const nodig = { x: halvePin(p.nrs) + halvePin(q.nrs), y: PIN };
        // Pinnen zijn rond, of ovaal bij meer nummers.
        const dx = (q.x - p.x) / nodig.x || 0.01;
        const dy = (q.y - p.y) / nodig.y;
        const ver = Math.hypot(dx, dy);
        if (ver > 0.99) continue;
        const duw = (1 - ver) / ver / 2;
        p.x -= dx * duw * nodig.x;
        p.y -= dy * duw * nodig.y;
        q.x += dx * duw * nodig.x;
        q.y += dy * duw * nodig.y;
        geschoven = true;
      }
    });
    if (!geschoven) break;
  }
  return uit;
}

const ICOON = 30;

/**
 * Hoeveel pixels elk icoon opschuift om vrij te staan van pinnen, labels en andere
 * iconen: liefst op de lijn, anders ernaast. Null als er geen plek is; na inzoomen wel.
 */
export function plaatsIconen(
  lijnen: { van: Pixel; naar: Pixel; icoon: Pixel }[],
  pinnen: (Pixel & { nrs: number })[],
  labels: Vak[] = [],
): ([number, number] | null)[] {
  const bezet = pinnen.map(pinVak).concat(labels);
  return lijnen.map(({ van, naar, icoon }) => {
    const dx = naar.x - van.x;
    const dy = naar.y - van.y;
    const lengte = Math.hypot(dx, dy) || 1;
    for (const afstand of [0, 24, -24, 32, -32, 40, -40]) {
      for (const deel of [0.42, 0.5, 0.34, 0.58, 0.26, 0.66, 0.74]) {
        const x = van.x + deel * dx - (dy / lengte) * afstand;
        const y = van.y + deel * dy + (dx / lengte) * afstand;
        const vak = { x: x - ICOON / 2, y: y - ICOON / 2, b: ICOON, h: ICOON };
        if (bezet.some((v) => overlap(vak, v) > 0)) continue;
        bezet.push(vak);
        return [Math.round(x - icoon.x), Math.round(y - icoon.y)];
      }
    }
    return null;
  });
}
