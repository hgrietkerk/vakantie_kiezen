import type { GezinRegel } from './gezinnen';
import { isGeheel, isObject, type Betaalwijze } from './opslag';

// Het beheer van de app zelf, achter een pincode. Gedeeld door de app en de Netlify-functies.

export interface Limiet {
  dag: number;
  maand: number;
}
export type Limieten = Record<Betaalwijze, Limiet>;

/** Het uitzoeken met één betaalwijze, voor alle gezinnen samen. */
export interface Verbruik {
  vandaag: number;
  /** Plaatsen die deze maand zijn uitgezocht. */
  maand: number;
  /** Van hoeveel daarvan de kosten zijn gemeten, en wat die samen kostten in dollars. */
  gemeten: number;
  aanvragen: number;
  kosten: number;
  /** Nieuwste eerst, bv. `2026-11`. */
  eerder: { maand: string; aantal: number }[];
}

export interface AppGegevens {
  betaalwijze: Betaalwijze;
  /** Of er een eigen API-sleutel is ingesteld. */
  eigenSleutel: boolean;
  limieten: Limieten;
  verbruik: Record<Betaalwijze, Verbruik>;
  gezinnen: GezinRegel[];
}

export type AppAntwoord =
  /** Er is nog geen pincode, of die moet nog worden ingevuld. */
  | { stand: 'nieuw' | 'pin'; naam: string }
  | { stand: 'open'; naam: string; gegevens: AppGegevens };

export type AppWijziging =
  | { soort: 'pinNieuw'; pin: string }
  | { soort: 'aanmelden'; pin: string }
  | { soort: 'pinWijzig'; pin: string; nieuw: string }
  | { soort: 'betaalwijze'; betaalwijze: Betaalwijze }
  | { soort: 'limiet'; betaalwijze: Betaalwijze; limiet: Limiet };

export const MAX_LIMIET: Limiet = { dag: 100, maand: 500 };
/** Netlify rekent een dollar aan API-gebruik om naar zoveel credits. */
export const CREDITS_PER_DOLLAR = 180;
/** Wat er minstens in het Netlify Pro-abonnement zit, voor alle projecten samen. */
export const ABONNEMENT_CREDITS = 3000;

export const isPin = (x: unknown): x is string => typeof x === 'string' && /^\d{6}$/.test(x);
const isBetaalwijze = (x: unknown): x is Betaalwijze => x === 'netlify' || x === 'eigen';

export function leesAppWijziging(x: unknown): AppWijziging | null {
  if (!isObject(x)) return null;
  switch (x.soort) {
    case 'pinNieuw':
    case 'aanmelden':
      return isPin(x.pin) ? { soort: x.soort, pin: x.pin } : null;
    case 'pinWijzig':
      return isPin(x.pin) && isPin(x.nieuw) ? { soort: 'pinWijzig', pin: x.pin, nieuw: x.nieuw } : null;
    case 'betaalwijze':
      return isBetaalwijze(x.betaalwijze) ? { soort: 'betaalwijze', betaalwijze: x.betaalwijze } : null;
    case 'limiet': {
      const l = x.limiet;
      if (!isBetaalwijze(x.betaalwijze) || !isObject(l) || !isGeheel(l.dag, 0, MAX_LIMIET.dag) || !isGeheel(l.maand, 0, MAX_LIMIET.maand)) return null;
      return { soort: 'limiet', betaalwijze: x.betaalwijze, limiet: { dag: l.dag, maand: l.maand } };
    }
    default:
      return null;
  }
}
