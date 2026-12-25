import type { Plaats, Reis } from '../data/types';

// Weer uit het archief van Open-Meteo: gratis, zonder sleutel, voor elk punt op aarde.
const API = 'https://archive-api.open-meteo.com/v1/archive';
const JAREN = 5;
/** Het archief loopt ongeveer vijf dagen achter. */
const ACHTERSTAND_DAGEN = 7;
const DAG_MS = 86_400_000;

const VELDEN = [
  'temperature_2m_mean', 'temperature_2m_max', 'temperature_2m_min', 'apparent_temperature_max',
  'relative_humidity_2m_mean', 'sunshine_duration', 'daylight_duration', 'precipitation_sum',
] as const;

type Dagen = Record<(typeof VELDEN)[number], (number | null)[]>;

/** Vanaf zoveel mm telt een uur als regen. Het archief kent ook sporen van 0,1 mm, en dan lijkt het de hele dag te regenen. */
const REGENUUR_MM = 0.5;

export interface Weer {
  gemiddeld: number;
  overdag: number;
  nacht: number;
  gevoel: number;
  /** Relatieve luchtvochtigheid in procenten. */
  vocht: number;
  /** Uren per dag. */
  zon: number;
  daglicht: number;
  /** Dagen met minstens 1 mm, en de hoeveelheid, over de hele reis. */
  regendagen: number;
  regenMm: number;
  /** Uren met regen, gemiddeld per dag. */
  regenUren: number;
}

export interface Periode {
  van: string;
  tot: string;
}

/** Dezelfde dagen in de laatste jaren waarvan het archief compleet is, nieuwste eerst. */
export function weerPeriodes({ vertrek, dagen }: Pick<Reis, 'vertrek' | 'dagen'>, nu = Date.now()): Periode[] {
  const [jaar, maand, dag] = vertrek.split('-').map(Number);
  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  const periodes: Periode[] = [];
  for (let j = Math.min(jaar, new Date(nu).getUTCFullYear()); periodes.length < JAREN; j--) {
    const van = Date.UTC(j, maand - 1, dag);
    const tot = van + (dagen - 1) * DAG_MS;
    if (tot < nu - ACHTERSTAND_DAGEN * DAG_MS) periodes.push({ van: iso(van), tot: iso(tot) });
  }
  return periodes;
}

/** Middelt alle dagen van alle jaren; null als er te weinig gegevens zijn. */
export function vatSamen(jaren: Dagen[], regenPerUur: (number | null)[], reisdagen: number): Weer | null {
  const alle = (veld: keyof Dagen) => jaren.flatMap((j) => j[veld]).filter((n) => n !== null);
  const gem = (veld: keyof Dagen) => alle(veld).reduce((som, n) => som + n, 0) / alle(veld).length;
  const regenuren = regenPerUur.filter((n) => n !== null);
  if (!regenuren.length || VELDEN.some((v) => !alle(v).length)) return null;
  const regen = alle('precipitation_sum');
  return {
    gemiddeld: gem('temperature_2m_mean'),
    overdag: gem('temperature_2m_max'),
    nacht: gem('temperature_2m_min'),
    gevoel: gem('apparent_temperature_max'),
    vocht: gem('relative_humidity_2m_mean'),
    zon: gem('sunshine_duration') / 3600,
    daglicht: gem('daylight_duration') / 3600,
    regendagen: (regen.filter((mm) => mm >= 1).length / regen.length) * reisdagen,
    regenMm: gem('precipitation_sum') * reisdagen,
    regenUren: (regenuren.filter((mm) => mm >= REGENUUR_MM).length / regenuren.length) * 24,
  };
}

export const uren = (n: number) => n.toLocaleString('nl-NL', { maximumFractionDigits: 1 });

/** Het weer in één zin. */
export function weerZin(w: Weer, reisdagen: number): string {
  const temperatuur =
    w.overdag < 5 ? 'koud' : w.overdag < 13 ? 'fris' : w.overdag < 20 ? 'zacht' : w.overdag < 25 ? 'aangenaam' : w.overdag < 35 ? 'warm' : 'heet';
  const zon = w.zon / w.daglicht;
  const lucht = zon >= 0.55 ? 'zonnig' : zon >= 0.35 ? 'wisselend bewolkt' : 'vaak bewolkt';
  const uur = w.regenUren < 0.5 ? 'minder dan een half uur' : `${uren(w.regenUren)} uur`;
  const nat = w.regendagen / reisdagen;
  const regen =
    nat >= 0.5 ? `${zon >= 0.55 ? 'maar wel ' : ''}in een natte tijd, met gemiddeld ${uur} regen per dag`
    : nat >= 0.25 ? `met af en toe een bui (gemiddeld ${uur} regen per dag)`
    : nat >= 0.1 ? `met weinig regen (gemiddeld ${uur} per dag)`
    : 'met bijna geen regen';
  const vocht = w.overdag < 20 ? '' : w.vocht >= 75 ? ' en een hoge luchtvochtigheid' : w.vocht <= 40 ? ' en droge lucht' : '';
  return `Het is er ${temperatuur} en ${lucht}, ${regen}${vocht}.`;
}

const bewaard = new Map<string, Promise<Weer | null>>();

export function haalWeer({ lat, lon }: Pick<Plaats, 'lat' | 'lon'>, reis: Pick<Reis, 'vertrek' | 'dagen'>) {
  const periodes = weerPeriodes(reis);
  const sleutel = [lat, lon, periodes[0].van, reis.dagen].join();
  let weer = bewaard.get(sleutel);
  if (!weer) {
    weer = Promise.all(
      periodes.map(async ({ van, tot }) => {
        const vraag = new URLSearchParams({
          latitude: lat.toFixed(2), longitude: lon.toFixed(2),
          start_date: van, end_date: tot, daily: VELDEN.join(), hourly: 'precipitation', timezone: 'auto',
        });
        const antwoord = await fetch(`${API}?${vraag}`);
        if (!antwoord.ok) throw new Error(`Weer ophalen mislukt (${antwoord.status})`);
        return (await antwoord.json()) as { daily: Dagen; hourly: { precipitation: (number | null)[] } };
      }),
    ).then((jaren) => vatSamen(jaren.map((j) => j.daily), jaren.flatMap((j) => j.hourly.precipitation), reis.dagen));
    weer.catch(() => bewaard.delete(sleutel)); // volgende keer opnieuw proberen
    bewaard.set(sleutel, weer);
  }
  return weer;
}
