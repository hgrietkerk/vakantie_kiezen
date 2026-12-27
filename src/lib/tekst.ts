import type { Bereik, Plaats, Reis, Vervoermiddel } from '../data/types';

export const euro = (bedrag: number) => '€ ' + bedrag.toLocaleString('nl-NL');

/** Een gezinscode in twee groepjes, zodat die makkelijker over te typen is. */
export const codeTekst = (code: string) => `${code.slice(0, 5)}-${code.slice(5)}`;

export const aantal = (n: number, enkel: string, meer: string) => `${n} ${n === 1 ? enkel : meer}`;

export const stemmenTekst = (n: number) => aantal(n, 'stem', 'stemmen');
export const dagenTekst = (n: number) => aantal(n, 'dag', 'dagen');
export const spelingTekst = (n: number) => (n ? `± ${dagenTekst(n)}` : 'Exact');
export const nachtenTekst = (n: number) => aantal(n, 'nacht', 'nachten');
/** De reisduur in nachten. Een reis is bewaard in dagen; vertrek- en terugreisdag tellen allebei mee. */
export const duurTekst = (dagen: number) => nachtenTekst(dagen - 1);

export const bereikTekst = (bereik: Bereik, { naam, land }: Pick<Plaats, 'naam' | 'land'>) =>
  ({ stad: `Alleen ${naam}`, regio: `Regio rond ${naam}`, land: `Het hele land: ${land}` })[bereik];

export function datum(iso: string, plusDagen: number, opties: Intl.DateTimeFormatOptions) {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + plusDagen);
  return d.toLocaleDateString('nl-NL', { ...opties, timeZone: 'UTC' });
}

/** De dagen waarop een vlucht mag vallen, bv. "tussen do 8 juli en ma 12 juli". */
export function vluchtPeriode({ vertrek, speling }: Reis, plusDagen: number) {
  const dag = (n: number) => datum(vertrek, n, { weekday: 'short', day: 'numeric', month: 'long' });
  return speling
    ? `tussen ${dag(plusDagen - speling)} en ${dag(plusDagen + speling)}`
    : `precies op ${dag(plusDagen)}`;
}

/** Hoe de prijs van de heen- en terugreis heet. */
export const reisTekst = (heenreis: Vervoermiddel) => (heenreis === 'vliegtuig' ? 'Vlucht' : 'Reis');
