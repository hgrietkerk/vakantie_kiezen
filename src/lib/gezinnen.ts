import type { Gezinslid, Reis } from '../data/types';
import { isGebied, type Gebied } from './gebied';
import { isGeheel, isLid, isObject, isTekst, leesReis } from './opslag';

// Gezinnen en hun vakanties. Gedeeld door de app en de Netlify-functies.

export interface Lid {
  id: Gezinslid;
  /** Leeg zolang er geen naam is ingevuld. */
  naam: string;
  /** Doet niet meer mee. De letter blijft bezet, zodat oude stemmen niet naar een ander gaan. */
  weg?: boolean;
}

export interface Gezin {
  id: string;
  naam: string;
  leden: Lid[];
  /** Wie er meegaan, in eigen woorden; gaat mee bij het uitzoeken. */
  samenstelling: string;
  /** Ontbreekt alleen bij het eerste gezin, tot de beheerder er een maakt. */
  code?: string;
  /** Wat aangemelde apparaten bewaren en meesturen; komt er samen met de code. */
  sleutel?: string;
  /** Hoeveel plaatsen dit gezin per maand mag laten uitzoeken. Geldt niet voor het eerste gezin. */
  max: number;
}

export interface Vakantie {
  id: string;
  naam: string;
  gebied: Gebied;
}

/** Wat een gezin van zichzelf te zien krijgt. */
export interface Overzicht {
  gezin: Gezin;
  /** Het eerste gezin beheert de andere gezinnen en betaalt het uitzoeken. */
  hoofdgezin: boolean;
  /** Hoeveel plaatsen dit gezin deze maand liet uitzoeken; alleen bij een eigen maximum. */
  gebruikt?: number;
  vakanties: (Vakantie & { reis: Reis; plaatsen: number })[];
}

/** Wat de overkoepelende beheerder van een gezin ziet. */
export type GezinRegel = Omit<Gezin, 'sleutel'> & { hoofdgezin: boolean; gebruikt?: number; vakanties: string[] };

export const EERSTE_GEZIN = 'eerste';
export const EERSTE_VAKANTIE = 'eerste';
export const STANDAARD_MAX = 10;
export const MAX_LEDEN = 8;
export const MAX_VAKANTIES = 30;
export const MAX_GEZINNEN = 20;

export type GezinsWijziging =
  | { soort: 'gezin'; naam: string; samenstelling: string; leden: { id: Gezinslid; naam: string }[] }
  /** Zonder id is het een nieuwe vakantie. */
  | { soort: 'vakantie'; id?: string; naam: string; gebied: Gebied; reis: Reis }
  | { soort: 'vakantieWeg'; id: string }
  // Alleen voor de overkoepelende beheerder:
  | { soort: 'gezinNieuw'; naam: string }
  | { soort: 'gezinMax'; id: string; max: number }
  | { soort: 'gezinCode'; id: string }
  | { soort: 'gezinWeg'; id: string };

export const isId = (x: unknown): x is string => typeof x === 'string' && /^[a-z0-9]{4,16}$/.test(x);
const naamVan = (x: unknown, max: number) => (isTekst(x, max) ? x.trim() : '');

export const actief = (g: Pick<Gezin, 'leden'>) => g.leden.filter((l) => !l.weg);
/** De bovenste op de lijst beheert het gezin. */
export const isBeheerder = (g: Pick<Gezin, 'leden'>, lid: string | null) => lid !== null && actief(g)[0]?.id === lid;

/** De volgende vrije letter; letters worden nooit opnieuw gebruikt. */
export const volgendeLetter = (ids: Gezinslid[]): Gezinslid | null => {
  const volgende = Math.max(64, ...ids.map((id) => id.charCodeAt(0))) + 1;
  return volgende <= 90 ? String.fromCharCode(volgende) : null;
};

/** Werkt de ledenlijst bij; wie ontbreekt, doet niet meer mee. De beheerder blijft altijd staan. */
export function werkLedenBij(oud: Lid[], nieuw: Pick<Lid, 'id' | 'naam'>[]): Lid[] {
  const beheerder = oud.find((l) => !l.weg)?.id;
  const bijgewerkt = oud.map((l): Lid => {
    const n = nieuw.find((x) => x.id === l.id);
    if (n) return { id: l.id, naam: n.naam };
    return l.id === beheerder ? l : { ...l, weg: true };
  });
  return [...bijgewerkt, ...nieuw.filter((n) => !oud.some((l) => l.id === n.id)).map(({ id, naam }) => ({ id, naam }))]
    .sort((a, b) => a.id.localeCompare(b.id));
}

/** Een code mag met kleine letters, spaties of een streepje worden ingetypt. */
export const leesCode = (x: string | null | undefined) => (x ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Controleert invoer van buiten en laat onbekende velden weg; null als iets niet klopt. */
export function leesGezinsWijziging(x: unknown): GezinsWijziging | null {
  if (!isObject(x)) return null;
  switch (x.soort) {
    case 'gezin': {
      const naam = naamVan(x.naam, 40);
      if (!naam || !isTekst(x.samenstelling, 200) || !Array.isArray(x.leden) || !x.leden.length || x.leden.length > MAX_LEDEN) return null;
      if (!x.leden.every((l) => isObject(l) && isLid(l.id) && isTekst(l.naam, 30))) return null;
      const leden = (x.leden as Lid[]).map((l) => ({ id: l.id, naam: l.naam.trim() }));
      if (new Set(leden.map((l) => l.id)).size !== leden.length) return null;
      return { soort: 'gezin', naam, samenstelling: x.samenstelling.trim(), leden };
    }
    case 'vakantie': {
      const naam = naamVan(x.naam, 40);
      const reis = leesReis(x.reis);
      if (!naam || !reis || !isGebied(x.gebied) || (x.id !== undefined && !isId(x.id))) return null;
      return { soort: 'vakantie', ...(x.id !== undefined && { id: x.id }), naam, gebied: x.gebied, reis };
    }
    case 'gezinNieuw': {
      const naam = naamVan(x.naam, 40);
      return naam ? { soort: 'gezinNieuw', naam } : null;
    }
    case 'gezinMax':
      return isId(x.id) && isGeheel(x.max, 0, 100) ? { soort: 'gezinMax', id: x.id, max: x.max } : null;
    case 'vakantieWeg':
    case 'gezinCode':
    case 'gezinWeg':
      return isId(x.id) ? { soort: x.soort, id: x.id } : null;
    default:
      return null;
  }
}
