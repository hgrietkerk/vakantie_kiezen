import type { Bereik, Categorie, Kostenpost, Locatie, Plaats, Reis } from '../data/types';
import { datum } from './tekst';

/** Wat Claude over een plaats heeft gevonden, met prijzen voor de reis van dat moment. */
export interface Uitslag {
  op: string;
  reis: Reis;
  /** Dit veld, het reisplan en de binnenlandse vluchten ontbreken bij oudere uitslagen. */
  bereik?: Bereik;
  reisplan?: string;
  binnenlandsPerPersoon?: number;
  soort: string;
  activiteiten: { naam: string; type: Categorie; tekst: string }[];
  periode: string;
  vluchtPerPersoon: number;
  overnachtenPerNacht: number;
  vervoerPerDag: number;
  etenPerDag: number;
  toelichting: string;
  traject: string;
  overstap: string;
  bestemming: string;
  bronnen: { titel: string; url: string }[];
}

export type Uitzoekstand = { stand: 'bezig'; sinds: string; bereik: Bereik; begonnen?: boolean } | { stand: 'mislukt'; reden: string };

/** Een achtergrondfunctie stopt na 15 minuten; daarna komt er geen antwoord meer. */
const MAX_DUUR_MS = 16 * 60_000;

export const isBezig = (s: Uitzoekstand | undefined, nu = Date.now()) =>
  s?.stand === 'bezig' && nu - Date.parse(s.sinds) < MAX_DUUR_MS;

/** Een plaats met de uitslag erbij is een gewone locatie, met totaalprijs. */
export function maakLocatie(p: Plaats, u: Uitslag): Locatie {
  const { personen, dagen, vertrek } = u.reis;
  const kosten: Kostenpost[] = [
    { naam: 'Vlucht', bedrag: u.vluchtPerPersoon, per: 'p.p.', aantal: personen, eenheid: 'personen' },
    ...(u.binnenlandsPerPersoon
      ? [{ naam: 'Vluchten ter plaatse', bedrag: u.binnenlandsPerPersoon, per: 'p.p.', aantal: personen, eenheid: 'personen' }]
      : []),
    { naam: 'Overnachten', bedrag: u.overnachtenPerNacht, per: 'per nacht', aantal: dagen - 1, eenheid: 'nachten' },
    { naam: 'Vervoer', bedrag: u.vervoerPerDag, per: 'per dag', aantal: dagen, eenheid: 'dagen' },
    { naam: 'Eten', bedrag: u.etenPerDag, per: 'per dag', aantal: dagen, eenheid: 'dagen' },
  ];
  return {
    ...p,
    vlucht: u.vluchtPerPersoon,
    totaal: kosten.reduce((som, k) => som + k.bedrag * k.aantal, 0),
    onderzoek: {
      soort: u.soort,
      uitgezochtOp: datum(u.op.slice(0, 10), 0, { day: 'numeric', month: 'long' }),
      // De telefoon toont een kortere lijst.
      activiteiten: u.activiteiten.map((a, i) => (i < 5 ? { ...a, kort: a.naam } : a)),
      periode: u.periode,
      kosten,
      kostenToelichting: u.toelichting,
      vlucht: {
        traject: u.traject,
        vertrek: `Richtprijs voor vertrek rond ${datum(vertrek, 0, { day: 'numeric', month: 'long' })}`,
        overstap: u.overstap,
      },
      bestemming: u.bestemming,
      reis: u.reis,
      bereik: u.bereik,
      reisplan: u.reisplan,
      bronnen: u.bronnen,
    },
  };
}
