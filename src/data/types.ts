export type Gezinslid = 'A' | 'B' | 'C' | 'D';

export type Categorie = 'Avontuur' | 'Strand' | 'Natuur' | 'Cultuur';

/** Hoe ver de reis gaat: in en om de plaats zelf, door de streek, of door het hele land. */
export type Bereik = 'stad' | 'regio' | 'land';

export interface Activiteit {
  naam: string;
  type: Categorie;
  tekst: string;
  /** Korte naam voor de telefoon; zonder korte naam staat hij daar niet in de lijst. */
  kort?: string;
}

export interface Kostenpost {
  naam: string;
  bedrag: number;
  per: string;
  aantal: number;
  eenheid: string;
}

/** Alles wat Claude over een locatie heeft uitgezocht. */
export interface Onderzoek {
  soort: string;
  uitgezochtOp: string;
  activiteiten: Activiteit[];
  periode: string;
  kosten: Kostenpost[];
  kostenToelichting: string;
  vlucht: { traject: string; vertrek: string; overstap: string };
  bestemming: string;
  /** De reis waarvoor de bedragen gelden. */
  reis: Reis;
  /** Ontbreekt bij plaatsen die zijn uitgezocht voordat dit werd gevraagd. */
  bereik?: Bereik;
  reisplan?: string;
  bronnen: { titel: string; url: string }[];
}

/** Een plaats op de kaart waarop het gezin kan stemmen. */
export interface Plaats {
  id: string;
  naam: string;
  /** Leeg als de plaats zelf een land is. */
  land: string;
  lat: number;
  lon: number;
  door: Gezinslid;
}

/** Een plaats die Claude heeft uitgezocht. */
export interface Locatie extends Plaats {
  vlucht: number;
  totaal: number;
  onderzoek: Onderzoek;
}

export interface Stop {
  naam: string;
  wat: string;
  nachten: number;
  aanZee: boolean;
}

/** Een route hoort bij de plaats met hetzelfde id. */
export interface Route {
  id: string;
  naam: string;
  door: Gezinslid;
  stops: Stop[];
}

export interface Reis {
  vertrek: string;
  speling: number;
  dagen: number;
  personen: number;
}
