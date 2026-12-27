// Plaatsen opzoeken bij Nominatim, de zoekdienst van OpenStreetMap.
// Die staat hooguit één verzoek per seconde toe en geen zoeken tijdens het typen.

import { inGebied, landcodes, type Gebied } from './gebied';

const API = 'https://nominatim.openstreetmap.org';
const TUSSENPOOS_MS = 1000;

/** Een plaats op de kaart die nog niet is toegevoegd. */
export interface Plek {
  id: string;
  naam: string;
  /** Leeg als de plek zelf een land is. */
  land: string;
  /** Streek of gemeente, om gelijknamige plaatsen uit elkaar te houden. */
  streek: string;
  /** Twee letters, zoals nl. */
  landcode: string;
  lat: number;
  lon: number;
  /** West, zuid, oost, noord. */
  vak: [number, number, number, number];
}

export interface Resultaat {
  osm_type: string;
  osm_id: number;
  category: string;
  addresstype: string;
  name: string;
  lat: string;
  lon: string;
  address?: Record<string, string>;
  boundingbox: [string, string, string, string];
}

const knip = (tekst: string) => tekst.slice(0, 100);

/** Een plaatsnaam op de kaart waarop is geklikt. */
export interface Label {
  id: string;
  naam: string;
  lat: number;
  lon: number;
}

const WIJK = ['suburb', 'city_district', 'borough', 'quarter', 'neighbourhood'];

export function leesPlek(r: Resultaat): Plek | null {
  if (!r.name || !['place', 'boundary', 'natural'].includes(r.category)) return null;
  const [zuid, noord, west, oost] = r.boundingbox.map(Number);
  const { country = '', state, county, city, town } = r.address ?? {};
  // Wie in een stad klikt, bedoelt de stad en niet de wijk.
  const naam = (WIJK.includes(r.addresstype) && (city ?? town)) || r.name;
  const streek = [state, county].find((s) => s && s !== naam) ?? '';
  return {
    id: `${r.osm_type[0]}${r.osm_id}`,
    naam: knip(naam),
    land: r.addresstype === 'country' ? '' : knip(country),
    streek,
    landcode: r.address?.country_code ?? '',
    lat: Number(r.lat),
    lon: Number(r.lon),
    vak: [west, zuid, oost, noord],
  };
}

let rij: Promise<unknown> = Promise.resolve();

function vraag<T>(pad: string, velden: Record<string, string | number>): Promise<T> {
  const antwoord = rij.then(async () => {
    const zoek = new URLSearchParams({ format: 'jsonv2', addressdetails: '1', 'accept-language': 'nl,en', layer: 'address,natural' });
    for (const [veld, waarde] of Object.entries(velden)) zoek.set(veld, String(waarde));
    const r = await fetch(`${API}/${pad}?${zoek}`);
    if (!r.ok) throw new Error(`Plaats opzoeken mislukt (${r.status})`);
    return r.json() as Promise<T>;
  });
  rij = antwoord.catch(() => {}).then(() => new Promise((klaar) => setTimeout(klaar, TUSSENPOOS_MS)));
  return antwoord;
}

export async function zoekPlekken(tekst: string, gebied: Gebied = 'wereld'): Promise<Plek[]> {
  const gevonden = await vraag<Resultaat[]>('search', { q: tekst, limit: 6, ...(gebied !== 'wereld' && { countrycodes: landcodes(gebied) }) });
  const uniek = new Map<string, Plek>();
  for (const plek of gevonden.map(leesPlek)) {
    if (!plek || !inGebied(gebied, plek)) continue;
    const sleutel = `${plek.naam}|${plek.streek}|${plek.land}`;
    if (!uniek.has(sleutel)) uniek.set(sleutel, plek);
  }
  return [...uniek.values()];
}

/**
 * Wat er wijzigt als een plaats een andere naam krijgt. Is dat de naam van het land,
 * dan wordt de plaats het hele land, met de plek in het midden daarvan.
 */
export async function hernoemd({ land }: Pick<Plek, 'land'>, invoer: string): Promise<Partial<Pick<Plek, 'naam' | 'land' | 'lat' | 'lon'>>> {
  const naam = knip(invoer.trim());
  if (!land || naam.toLowerCase() !== land.toLowerCase()) return { naam };
  try {
    const midden = (await zoekPlekken(land)).find((p) => !p.land);
    if (midden) return { naam: land, land: '', lat: midden.lat, lon: midden.lon };
  } catch (e) {
    // De naam wijzigen kan ook zonder de zoekdienst; de plek blijft dan staan.
    console.error(e);
  }
  return { naam: land, land: '' };
}

/** Hoe precies een punt wordt opgezocht: van land tot dorp. */
export const NIVEAU = { land: 3, streek: 5, stad: 10, dorp: 13 };

/** Wat op de kaart staat gaat voor: opzoeken op dat punt geeft vaak de wijk of gemeente. */
export function metLabel(plek: Plek, { id, naam, lat, lon }: Label): Plek {
  return { ...plek, id, naam: knip(naam), streek: plek.streek === naam ? '' : plek.streek, lat, lon };
}

/** De plaats op dit punt; null op zee. */
export async function plekOp(lat: number, lon: number, niveau: number, label?: Label): Promise<Plek | null> {
  const r = await vraag<Resultaat | { error: string }>('reverse', { lat, lon, zoom: niveau, layer: 'address' });
  const plek = 'error' in r ? null : leesPlek(r);
  return plek && label ? metLabel(plek, label) : plek;
}
