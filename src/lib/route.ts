import type { Stop, Vervoermiddel } from '../data/types';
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

/** Verwisselt stops. Het vervoer hoort bij de plek in de volgorde, niet bij de plaats. */
export function verplaats(stops: Stop[], van: number, naar: number): Stop[] {
  if (naar < 0 || naar >= stops.length) return stops;
  const nieuw = [...stops];
  nieuw[van] = { ...stops[naar], vervoer: stops[van].vervoer };
  nieuw[naar] = { ...stops[van], vervoer: stops[naar].vervoer };
  return nieuw;
}

export interface Pin {
  naam: string;
  lat: number;
  lon: number;
  /** Meer nummers als het gezin er vaker slaapt. */
  nrs: number[];
  dagen: number;
}

export function maakPinnen(stops: Stop[]): Pin[] {
  const pinnen = new Map<string, Pin>();
  stops.forEach(({ naam, lat, lon, nachten }, i) => {
    const pin = pinnen.get(naam) ?? { naam, lat, lon, nrs: [], dagen: 0 };
    pin.nrs.push(i + 1);
    pin.dagen += nachten;
    pinnen.set(naam, pin);
  });
  return [...pinnen.values()];
}

export interface Lijn {
  vervoer: Vervoermiddel;
  /** Lengte- en breedtegraad. */
  van: [number, number];
  naar: [number, number];
  /** Waar het vervoer op de lijn staat. */
  icoon: [number, number];
}

const RAD = Math.PI / 180;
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

/** Hoe ver het icoon naast de lijn moet staan (in pixels) om niet achter de nummers te verdwijnen. */
export function schuifIcoon(van: Pixel, naar: Pixel): [number, number] {
  const dx = naar.x - van.x;
  const dy = naar.y - van.y;
  const lengte = Math.hypot(dx, dy);
  if (lengte >= 50 || lengte === 0) return [0, 0];
  return [Math.round((-dy / lengte) * 30), Math.round((dx / lengte) * 30)];
}

export type Kant = 'rechts' | 'links' | 'boven' | 'onder';
export interface Rechthoek { x: number; y: number; b: number; h: number }

const LABEL_HOOGTE = 44;
const PIN = 18;
const overlap = (p: Rechthoek, q: Rechthoek) =>
  Math.max(0, Math.min(p.x + p.b, q.x + q.b) - Math.max(p.x, q.x)) * Math.max(0, Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y));

/** Kiest per pin de kant waar het label de andere pinnen, labels en iconen het minst bedekt. */
export function kiesKanten(
  pinnen: { x: number; y: number; breedte: number }[],
  iconen: { x: number; y: number }[],
  kaart: { b: number; h: number },
  /** Waar knoppen op de kaart staan. */
  knoppen: Rechthoek[] = [],
): Kant[] {
  const bezet = [...pinnen, ...iconen].map(({ x, y }) => ({ x: x - 14, y: y - 14, b: 28, h: 28 })).concat(knoppen);
  return pinnen.map(({ x, y, breedte: b }) => {
    const h = LABEL_HOOGTE;
    const kanten: Record<Kant, Rechthoek> = {
      rechts: { x: x + PIN, y: y - h / 2, b, h },
      links: { x: x - PIN - b, y: y - h / 2, b, h },
      boven: { x: x - b / 2, y: y - PIN - h, b, h },
      onder: { x: x - b / 2, y: y + PIN, b, h },
    };
    const last = (r: Rechthoek) =>
      bezet.reduce((som, z) => som + overlap(r, z), 0) + b * h - overlap(r, { x: 0, y: 0, ...kaart });
    const kant = (Object.keys(kanten) as Kant[]).reduce((beste, k) => (last(kanten[k]) < last(kanten[beste]) ? k : beste));
    bezet.push(kanten[kant]);
    return kant;
  });
}
