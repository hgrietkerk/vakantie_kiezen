import type { Plek, Reis, Rit, Stop } from '../data/types';

// Hoe ver en hoe lang het rijden is tussen twee overnachtingen, en of dat op een dag past.

export const THUIS: Plek = { naam: 'Amsterdam', lat: 52.37, lon: 4.9 };
export const STANDAARD_RIJUREN = 6;
export const MIN_RIJUREN = 2;
export const MAX_RIJUREN = 12;
/** Bij vakanties van voor deze instelling ontbreekt het maximum. */
export const maxRijuren = (reis: Reis) => reis.rijuren ?? STANDAARD_RIJUREN;

const RAD = Math.PI / 180;

/** Afstand hemelsbreed in kilometers. */
export function afstand(a: Plek, b: Plek) {
  const h = Math.sin(((b.lat - a.lat) * RAD) / 2) ** 2 +
    Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(((b.lon - a.lon) * RAD) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** West- en Midden-Europa, met veel snelwegen. Elders zijn wegen gemiddeld bochtiger en langzamer. */
const isSnel = ({ lat, lon }: Plek) => lat > 43 && lat < 60 && lon > -5 && lon < 20;

/** Ruwe schatting, voor ritten waar het onderzoek niets over zegt. */
export function schatRit(van: Plek, naar: Plek): Rit {
  const [omweg, snelheid] = isSnel(van) && isSnel(naar) ? [1.25, 85] : [1.4, 65];
  const km = afstand(van, naar) * omweg;
  return { van: van.naam, km: Math.round(km / 10) * 10, uren: Math.round((km / snelheid) * 2) / 2 };
}

/** De rit van de vorige plek naar deze; null als dat niet met de auto is. */
export function ritNaar(stop: Stop, vorige: Plek | undefined): Rit | null {
  if (stop.vervoer !== 'auto') return null;
  const van = vorige ?? THUIS;
  if (van.naam === stop.naam) return null;
  // Is de volgorde veranderd, dan klopt de gevonden rit niet meer.
  return stop.rit?.van === van.naam ? stop.rit : schatRit(van, stop);
}

/** De rit naar huis; null als het gezin niet met de eigen auto gaat. */
export function ritNaarHuis(stops: Stop[], gevonden?: Rit): Rit | null {
  const laatste = stops[stops.length - 1];
  if (stops[0]?.vervoer !== 'auto') return null;
  return gevonden?.van === laatste.naam ? gevonden : schatRit(laatste, THUIS);
}

/** Alle autoritten van de reis, met die van en naar huis. */
export const alleRitten = (stops: Stop[], terug?: Rit): Rit[] =>
  [...stops.map((s, i) => ritNaar(s, stops[i - 1])), ritNaarHuis(stops, terug)].filter((r) => r !== null);

export const urenTekst = (uren: number) => `${uren.toLocaleString('nl-NL', { maximumFractionDigits: 1 })} uur`;
export const ritTekst = ({ km, uren }: Rit) => `ongeveer ${km.toLocaleString('nl-NL')} km, ${urenTekst(uren)} rijden`;
/** Over hoeveel dagen een te lange rit verdeeld moet worden. */
export const dagenVoor = (rit: Rit, max: number) => Math.ceil(rit.uren / max);

export function leesRit(x: unknown): Rit | undefined {
  if (typeof x !== 'object' || x === null) return undefined;
  const { van, km, uren } = x as Record<string, unknown>;
  const goed = (n: unknown, max: number): n is number => typeof n === 'number' && n > 0 && n <= max;
  return typeof van === 'string' && van.length <= 100 && goed(km, 10_000) && goed(uren, 200) ? { van, km, uren } : undefined;
}
