// Waar een vakantie heen mag: de hele wereld, Europa, of een keuze uit landen.
// Gedeeld door de app en de Netlify-functies.

/** West, zuid, oost, noord. */
export type Kader = [number, number, number, number];

interface Land {
  naam: string;
  code: string;
  vak: Kader;
}

/** Landen, en delen van landen, waar een gezin uit kan kiezen. */
export const LANDEN = {
  nl: { naam: 'Nederland', code: 'nl', vak: [3.3, 50.7, 7.3, 53.6] },
  be: { naam: 'België', code: 'be', vak: [2.5, 49.4, 6.5, 51.6] },
  de: { naam: 'Duitsland', code: 'de', vak: [5.8, 47.2, 15.1, 55.1] },
  'fr-noord': { naam: 'Noord-Frankrijk', code: 'fr', vak: [-5.2, 48, 8.3, 51.2] },
  fr: { naam: 'Heel Frankrijk', code: 'fr', vak: [-5.2, 41.3, 9.7, 51.2] },
  lu: { naam: 'Luxemburg', code: 'lu', vak: [5.7, 49.4, 6.6, 50.2] },
  gb: { naam: 'Groot-Brittannië', code: 'gb', vak: [-8.2, 49.8, 1.9, 59.4] },
  ie: { naam: 'Ierland', code: 'ie', vak: [-10.6, 51.4, -5.9, 55.5] },
  dk: { naam: 'Denemarken', code: 'dk', vak: [8, 54.5, 15.3, 57.8] },
  no: { naam: 'Noorwegen', code: 'no', vak: [4.5, 57.9, 31.2, 71.3] },
  se: { naam: 'Zweden', code: 'se', vak: [10.9, 55.3, 24.2, 69.1] },
  ch: { naam: 'Zwitserland', code: 'ch', vak: [5.9, 45.8, 10.5, 47.9] },
  at: { naam: 'Oostenrijk', code: 'at', vak: [9.5, 46.3, 17.2, 49.1] },
  it: { naam: 'Italië', code: 'it', vak: [6.6, 36.6, 18.6, 47.1] },
  es: { naam: 'Spanje', code: 'es', vak: [-9.4, 35.9, 4.4, 43.9] },
  pt: { naam: 'Portugal', code: 'pt', vak: [-9.6, 36.9, -6.1, 42.2] },
  pl: { naam: 'Polen', code: 'pl', vak: [14.1, 49, 24.2, 54.9] },
  cz: { naam: 'Tsjechië', code: 'cz', vak: [12, 48.5, 18.9, 51.1] },
  hr: { naam: 'Kroatië', code: 'hr', vak: [13.4, 42.3, 19.5, 46.6] },
  gr: { naam: 'Griekenland', code: 'gr', vak: [19.3, 34.8, 28.3, 41.8] },
} satisfies Record<string, Land>;

export type LandId = keyof typeof LANDEN;
export const LAND_IDS = Object.keys(LANDEN) as LandId[];

export type Gebied = 'wereld' | 'europa' | LandId[];

const EUROPA =
  'ad,al,at,ba,be,bg,by,ch,cy,cz,de,dk,ee,es,fi,fo,fr,gb,gg,gi,gr,hr,hu,ie,im,is,it,je,li,lt,lu,lv,mc,md,me,mk,mt,nl,no,pl,pt,ro,rs,se,si,sk,sm,ua,va,xk';
/** Het deel waar de meeste landen liggen; IJsland en het hoge noorden vallen net buiten beeld. */
const EUROPA_VAK: Kader = [-11, 35, 41, 62];

export const isGebied = (x: unknown): x is Gebied =>
  x === 'wereld' || x === 'europa' ||
  (Array.isArray(x) && x.length > 0 && new Set(x).size === x.length && x.every((l) => LAND_IDS.includes(l)));

const som = (delen: string[]) => (delen.length > 1 ? `${delen.slice(0, -1).join(', ')} en ${delen[delen.length - 1]}` : delen[0]);

export function gebiedTekst(g: Gebied): string {
  if (g === 'wereld') return 'Hele wereld';
  if (g === 'europa') return 'Europa';
  return som(LAND_IDS.filter((l) => g.includes(l)).map((l) => LANDEN[l].naam));
}

/** Wat er op de kaart in beeld moet; null voor de hele wereld. */
export function kaderVan(g: Gebied): Kader | null {
  if (g === 'wereld') return null;
  if (g === 'europa') return EUROPA_VAK;
  const vakken = g.map((l) => LANDEN[l].vak);
  const zuid = Math.min(...vakken.map((v) => v[1]));
  const noord = Math.max(...vakken.map((v) => v[3]));
  // Bij meer landen mag er boven en onder een randje af, anders blijft de kaart te ver uitgezoomd.
  const rand = g.length > 1 ? (noord - zuid) * 0.08 : 0;
  return [Math.min(...vakken.map((v) => v[0])), zuid + rand, Math.max(...vakken.map((v) => v[2])), noord - rand];
}

/** Landcodes voor de zoekdienst; leeg voor de hele wereld. */
export const landcodes = (g: Gebied): string =>
  g === 'wereld' ? '' : g === 'europa' ? EUROPA : [...new Set(g.map((l) => LANDEN[l].code))].join(',');

export function inGebied(g: Gebied, { landcode, lat, lon }: { landcode: string; lat: number; lon: number }): boolean {
  if (g === 'wereld') return true;
  // Overzeese gebieden hebben vaak de landcode van het moederland.
  if (lat < 27 || lat > 82 || lon < -32 || lon > 45) return false;
  if (g === 'europa') return EUROPA.split(',').includes(landcode);
  return g.some((l) => LANDEN[l].code === landcode && (l !== 'fr-noord' || lat >= LANDEN[l].vak[1]));
}
