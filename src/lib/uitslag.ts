import type { Bereik, Bron, Categorie, Kostendetails, Kostenpost, Locatie, Niveau, Plaats, PostId, Reis, Rit, Stop, StopUitleg, Vervoermiddel } from '../data/types';
import type { Betaalwijze } from './opslag';
import { datum } from './tekst';

/** Wat Claude over een plaats heeft gevonden, met prijzen voor de reis van dat moment. */
export interface Uitslag {
  op: string;
  reis: Reis;
  /** Dit veld en het reisplan ontbreken bij oudere uitslagen. */
  bereik?: Bereik;
  /** Plekken waar het gezin langs wilde. */
  langs?: string;
  /** Wat het gezin bij opnieuw doorrekenen wilde veranderen aan de ingestelde route. */
  wens?: string;
  reisplan?: string;
  soort: string;
  activiteiten: { naam: string; type: Categorie; tekst: string; toelichting?: string; foto?: string; prijs?: number }[];
  /** De stops van het reisplan; ontbreekt bij oudere uitslagen. */
  route?: Stop[];
  /** De autorit van de laatste stop naar huis, als het gezin met de eigen auto gaat. */
  terugrit?: Rit;
  /** Uitleg per stop, op naam. Los van de route, zodat die ook klopt als het gezin de route aanpast. */
  stopuitleg?: Record<string, StopUitleg>;
  periode: string;
  /** Oudere uitslagen hebben in plaats hiervan losse bedragen. */
  kosten?: Record<PostId, Kostendetails>;
  vluchtPerPersoon?: number;
  binnenlandsPerPersoon?: number;
  overnachtenPerNacht?: number;
  vervoerPerDag?: number;
  etenPerDag?: number;
  fotos?: string[];
  toelichting: string;
  traject: string;
  overstap: string;
  /** Hoe het gezin er vanuit huis komt; zonder dit veld is dat vliegen. */
  heenreis?: Vervoermiddel;
  bestemming: string;
  bronnen: Bron[];
}

/** Wat het gezin vraagt bij het uitzoeken. */
export interface Zoekvraag {
  bereik: Bereik;
  /** Plekken waar het gezin bij een nieuwe route langs wil. */
  langs?: string;
  /** Aanwezig als de ingestelde route moet blijven; leeg als het gezin verder niets wil veranderen. */
  wens?: string;
}

export type Uitzoekstand = ({ stand: 'bezig'; sinds: string; betaalwijze?: Betaalwijze; begonnen?: boolean } & Zoekvraag) | { stand: 'mislukt'; reden: string };

/** Een achtergrondfunctie stopt na 15 minuten; daarna komt er geen antwoord meer. */
const MAX_DUUR_MS = 16 * 60_000;

export const isBezig = (s: Uitzoekstand | undefined, nu = Date.now()) =>
  s?.stand === 'bezig' && nu - Date.parse(s.sinds) < MAX_DUUR_MS;

export const NIVEAUS: Niveau[] = ['eenvoudig', 'gemiddeld', 'luxe'];

const OUD_VELD = {
  vlucht: 'vluchtPerPersoon', binnenlands: 'binnenlandsPerPersoon', overnachten: 'overnachtenPerNacht',
  vervoer: 'vervoerPerDag', eten: 'etenPerDag',
} as const;

/** Elke kostenpost op hetzelfde niveau, om plaatsen eerlijk te vergelijken. */
export const allesOp = (n: Niveau): Record<PostId, Niveau> => ({ vlucht: n, binnenlands: n, overnachten: n, vervoer: n, eten: n });

/** Een plaats met de uitslag erbij is een gewone locatie, met de prijs van wat het gezin koos. */
export function maakLocatie(p: Plaats, u: Uitslag, keuzes: Partial<Record<PostId, Niveau>> = {}, gekozen: string[] = []): Locatie {
  const { personen, dagen, vertrek } = u.reis;
  const maakPost = (post: PostId, naam: string, per: string, aantal: number, eenheid: string): Kostenpost => {
    const details = u.kosten?.[post];
    const keuze = keuzes[post];
    const niveau = keuze && details?.niveaus[keuze] ? keuze : 'gemiddeld';
    const bedrag = details ? details.niveaus[niveau]!.bedrag : (u[OUD_VELD[post]] ?? 0);
    return { post, naam, bedrag, per, aantal, eenheid, niveau, details };
  };
  const heenreis = u.heenreis ?? 'vliegtuig';
  const vlucht = maakPost('vlucht', heenreis === 'vliegtuig' ? 'Vlucht' : 'Heen- en terugreis', 'p.p.', personen, 'personen');
  const activiteiten = u.activiteiten.map((a) => ({ ...a, gekozen: a.prijs !== undefined && gekozen.includes(a.naam) }));
  const activiteitenPost: Kostenpost = {
    post: 'activiteiten', naam: 'Activiteiten', per: 'p.p.', aantal: personen, eenheid: 'personen', niveau: 'gemiddeld',
    bedrag: activiteiten.reduce((som, a) => som + (a.gekozen ? a.prijs! : 0), 0),
  };
  const kosten = [
    vlucht,
    maakPost('binnenlands', 'Vluchten ter plaatse', 'p.p.', personen, 'personen'),
    maakPost('overnachten', 'Overnachten', 'per nacht', dagen - 1, 'nachten'),
    maakPost('vervoer', 'Vervoer', 'per dag', dagen, 'dagen'),
    maakPost('eten', 'Eten', 'per dag', dagen, 'dagen'),
    // Bij oudere uitslagen zijn de prijzen niet bekend.
    ...(activiteiten.some((a) => a.prijs !== undefined) ? [activiteitenPost] : []),
  ].filter((k) => k.post !== 'binnenlands' || k.bedrag > 0);
  return {
    ...p,
    vlucht: vlucht.bedrag,
    totaal: kosten.reduce((som, k) => som + k.bedrag * k.aantal, 0),
    onderzoek: {
      soort: u.soort,
      uitgezochtOp: datum(u.op.slice(0, 10), 0, { day: 'numeric', month: 'long' }),
      activiteiten,
      periode: u.periode,
      kosten,
      kostenToelichting: u.toelichting,
      vlucht: {
        traject: u.traject,
        vertrek: `Richtprijs voor vertrek rond ${datum(vertrek, 0, { day: 'numeric', month: 'long' })}`,
        overstap: u.overstap,
      },
      heenreis,
      bestemming: u.bestemming,
      reis: u.reis,
      bereik: u.bereik,
      langs: u.langs,
      wens: u.wens,
      reisplan: u.reisplan,
      heeftRoute: !!u.route?.length,
      terugrit: u.terugrit,
      stopuitleg: u.stopuitleg,
      fotos: u.fotos ?? [],
      bronnen: u.bronnen,
    },
  };
}
