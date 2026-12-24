export type Gezinslid = 'A' | 'B' | 'C' | 'D';

export type Categorie = 'Avontuur' | 'Strand' | 'Natuur';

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
}

export interface Locatie {
  id: string;
  naam: string;
  door: Gezinslid;
  vlucht: number;
  totaal: number;
  /** Positie op de wereldkaart, in procenten. */
  kaart: { x: number; y: number; onder?: boolean; mobielY?: number };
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
