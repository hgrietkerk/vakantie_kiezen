/** De letter van een deelnemer binnen het gezin; de namen staan bij het gezin. */
export type Gezinslid = string;

export type Categorie = 'Avontuur' | 'Strand' | 'Natuur' | 'Cultuur';

/** Hoe ver de reis gaat: in en om de plaats zelf, door de streek, of door het hele land. */
export type Bereik = 'stad' | 'regio' | 'land';

export interface Activiteit {
  naam: string;
  type: Categorie;
  tekst: string;
  /** Uitleg en Wikipedia-artikel met foto voor het venster; ontbreken bij oudere uitslagen. */
  toelichting?: string;
  foto?: string;
  /** Per persoon; ontbreekt bij oudere uitslagen. */
  prijs?: number;
  /** Of het gezin deze activiteit wil doen; dan telt de prijs mee. */
  gekozen?: boolean;
}

export type Niveau = 'eenvoudig' | 'gemiddeld' | 'luxe';
export type PostId = 'vlucht' | 'binnenlands' | 'overnachten' | 'vervoer' | 'eten';

export interface Bron {
  titel: string;
  url: string;
}

/** Waarop een bedrag steunt. Alleen `gemiddeld` als er niets te kiezen valt. */
export interface Kostendetails {
  niveaus: Partial<Record<Niveau, { bedrag: number; aanname: string }>> & { gemiddeld: { bedrag: number; aanname: string } };
  bronnen: Bron[];
}

export interface Kostenpost {
  post: PostId | 'activiteiten';
  /** Wat het gezin koos; daar hoort `bedrag` bij. */
  niveau: Niveau;
  /** Ontbreekt bij plaatsen die zijn uitgezocht voordat Claude de aannames meegaf. */
  details?: Kostendetails;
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
  /** Hoe het gezin er vanuit huis komt. */
  heenreis: Vervoermiddel;
  bestemming: string;
  /** De reis waarvoor de bedragen gelden. */
  reis: Reis;
  /** Ontbreekt bij plaatsen die zijn uitgezocht voordat dit werd gevraagd. */
  bereik?: Bereik;
  /** Plekken waar het gezin langs wil, in eigen woorden. */
  langs?: string;
  /** Wat het gezin aan de ingestelde route wilde veranderen, in eigen woorden. */
  wens?: string;
  reisplan?: string;
  heeftRoute: boolean;
  /** De autorit van de laatste stop naar huis. */
  terugrit?: Rit;
  /** Uitleg per stop uit het voorstel, op naam; ontbreekt bij oudere uitslagen. */
  stopuitleg?: Record<string, StopUitleg>;
  /** Wikipedia-artikelen met een passende foto, de beste eerst. */
  fotos: string[];
  bronnen: Bron[];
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

export type Vervoermiddel = 'auto' | 'trein' | 'bus' | 'boot' | 'vliegtuig';

export interface Plek {
  naam: string;
  lat: number;
  lon: number;
}

/** Een autorit vanaf een andere plek. */
export interface Rit {
  van: string;
  km: number;
  /** Rijtijd zonder pauzes. */
  uren: number;
}

export interface Stop {
  naam: string;
  wat: string;
  nachten: number;
  aanZee: boolean;
  lat: number;
  lon: number;
  /** Hoe het gezin hier komt vanaf de vorige stop. */
  vervoer: Vervoermiddel;
  /** Hoe ver dat rijden is, volgens het onderzoek. */
  rit?: Rit;
}

/** Waarom het gezin bij een stop komt. */
export interface StopUitleg {
  waarom: string;
  uniek: string;
  doen: string;
  /** Engels Wikipedia-artikel met een passende foto, of leeg. */
  foto: string;
}

/** Een route hoort bij de plaats met hetzelfde id. */
export interface Route {
  id: string;
  naam: string;
  /** Wie de route het laatst aanpaste; ontbreekt bij het voorstel uit het onderzoek. */
  door?: Gezinslid;
  stops: Stop[];
}

export interface Reis {
  vertrek: string;
  speling: number;
  dagen: number;
  personen: number;
  /** Hoeveel uur het gezin hooguit rijdt op een dag. */
  rijuren?: number;
}
