export type Gezinslid = 'A' | 'B' | 'C' | 'D';

export type Categorie = 'Avontuur' | 'Strand' | 'Natuur' | 'Cultuur';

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
  /** De reis waarvoor de bedragen gelden; ontbreekt bij de voorbeelden. */
  reis?: Reis;
  bronnen?: { titel: string; url: string }[];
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

/** Een plaats waarvan ook de kosten bekend zijn. */
export interface Locatie extends Plaats {
  vlucht: number;
  totaal: number;
  /** Zet het label op de kaart onder het punt. */
  onder?: boolean;
  onderzoek?: Onderzoek;
}

export interface Stop {
  naam: string;
  wat: string;
  nachten: number;
  /** Positie op de routekaart, in procenten. */
  x: number;
  y: number;
  aanZee: boolean;
}

export interface Route {
  id: string;
  door: Gezinslid;
  kaart: string;
  huis: string;
  stops: Stop[];
}

export interface Reis {
  vertrek: string;
  speling: number;
  dagen: number;
  personen: number;
}
