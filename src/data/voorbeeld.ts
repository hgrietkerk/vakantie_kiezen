import baliLombok from '../assets/bali-lombok.svg';
import costaRica from '../assets/costa-rica.svg';
import sriLanka from '../assets/sri-lanka.svg';
import type { Gezinslid, Locatie, Reis, Route, Stop } from './types';

// Voorbeeldgegevens uit het ontwerp. Er is nog geen backend.

export const GEZIN: Gezinslid[] = ['A', 'B', 'C', 'D'];

/** Het gezinslid dat de app nu gebruikt. */
export const IK: Gezinslid = 'A';

export const REIS: Reis = { vertrek: '2027-07-10', speling: 2, dagen: 21, personen: 4 };

export const STEMMEN: Record<string, Gezinslid[]> = {
  vn: ['B'],
  sl: ['B', 'D'],
  ba: ['C', 'D'],
  za: ['C'],
  cr: ['B', 'C'],
};

/** De plaats die in het ontwerp nog moet worden toegevoegd. */
export const NIEUW_ID = 'cr';

export const LOCATIES: Locatie[] = [
  { id: 'sl', naam: 'Sri Lanka', door: 'A', vlucht: 780, totaal: 6215, kaart: { x: 69.4, y: 59.3 } },
  { id: 'vn', naam: 'Vietnam', door: 'B', vlucht: 850, totaal: 6185, kaart: { x: 76.9, y: 54.3, mobielY: 52.3 } },
  { id: 'za', naam: 'Zuid-Afrika', door: 'C', vlucht: 820, totaal: 7710, kaart: { x: 52.1, y: 84.2, mobielY: 82 } },
  { id: 'ba', naam: 'Bali en Lombok', door: 'D', vlucht: 940, totaal: 6850, kaart: { x: 79.2, y: 68.5, onder: true } },
  {
    id: 'cr',
    naam: 'Costa Rica',
    door: 'B',
    vlucht: 890,
    totaal: 8400,
    kaart: { x: 23.4, y: 57.5 },
    onderzoek: {
      soort: 'Rondreis',
      uitgezochtOp: '24 december',
      activiteiten: [
        { naam: 'Raften op de Pacuare', type: 'Avontuur', tekst: 'Hele dag wildwatervaren door het regenwoud', kort: 'Raften op de Pacuare' },
        { naam: 'Ziplinen in Monteverde', type: 'Avontuur', tekst: 'Kabelbanen boven het nevelwoud', kort: 'Ziplinen in Monteverde' },
        { naam: 'Surfles in Santa Teresa', type: 'Strand', tekst: 'Lange zandstranden, golven voor beginners en gevorderden', kort: 'Surfles in Santa Teresa' },
        { naam: 'Snorkelen bij Isla del Caño', type: 'Strand', tekst: 'Boottocht vanaf de kust bij Uvita' },
        { naam: 'Wandelen bij vulkaan Arenal', type: 'Natuur', tekst: 'Lavavelden, watervallen en warmwaterbronnen', kort: 'Vulkaan Arenal' },
        { naam: 'Walvissen kijken bij Uvita', type: 'Natuur', tekst: 'Bultruggen, seizoen vanaf half juli' },
      ],
      periode: 'Juli is regenseizoen. De ochtenden zijn vaak droog, de buien vallen meestal in de middag.',
      kosten: [
        { naam: 'Vlucht', bedrag: 890, per: 'p.p.', aantal: 4, eenheid: 'personen' },
        { naam: 'Overnachten', bedrag: 95, per: 'per nacht', aantal: 20, eenheid: 'nachten' },
        { naam: 'Vervoer', bedrag: 55, per: 'per dag', aantal: 21, eenheid: 'dagen' },
        { naam: 'Eten', bedrag: 85, per: 'per dag', aantal: 21, eenheid: 'dagen' },
      ],
      kostenToelichting:
        'Voorbeeldbedragen voor 4 personen. Overnachten in eenvoudige hotels, vervoer per huurauto.',
      vlucht: {
        traject: 'Amsterdam – San José',
        vertrek: 'ma 12 juli, 2 dagen later dan gepland',
        overstap: '1 overstap van 2 u 10',
      },
      bestemming: 'San José',
    },
  },
];

const stop = (naam: string, wat: string, nachten: number, x: number, y: number, aanZee = false): Stop => ({
  naam, wat, nachten, x, y, aanZee,
});

export const ROUTES: Route[] = [
  {
    id: 'cr',
    door: 'D',
    kaart: costaRica,
    huis: 'Rit naar San José en terugvlucht',
    stops: [
      stop('San José', 'Aankomst, huurauto ophalen', 1, 54.4, 42.3),
      stop('La Fortuna', 'Vulkaan Arenal, raften, warmwaterbronnen', 4, 40, 27.2),
      stop('Monteverde', 'Ziplinen, nachtwandeling in het nevelwoud', 3, 35.3, 31.7),
      stop('Santa Teresa', 'Surfles en strand', 6, 26.3, 50.1, true),
      stop('Uvita', 'Snorkelen, walvissen kijken, strand', 4, 63.1, 63.8, true),
    ],
  },
  {
    id: 'sl',
    door: 'B',
    kaart: sriLanka,
    huis: 'Terugvlucht vanaf Colombo',
    stops: [
      stop('Negombo', 'Aankomst en uitrusten', 1, 28, 61),
      stop('Sigiriya', 'Leeuwenrots beklimmen, olifanten kijken', 3, 49.1, 47.8),
      stop('Trincomalee', 'Snorkelen en strand', 4, 58.6, 32.3, true),
      stop('Kandy', 'Tempel van de Tand, theeplantages', 3, 46.6, 63.1),
      stop('Ella', 'Treinrit door de bergen, wandelen', 3, 55.4, 72.8),
      stop('Arugam Bay', 'Surfles en strand', 5, 72.2, 73.5, true),
      stop('Negombo', 'Laatste nacht bij het vliegveld', 1, 29.5, 69),
    ],
  },
  {
    id: 'ba',
    door: 'C',
    kaart: baliLombok,
    huis: 'Terugvlucht vanaf Denpasar',
    stops: [
      stop('Ubud', 'Raften, rijstterrassen', 4, 20.4, 50.5),
      stop('Munduk', 'Wandelen naar watervallen', 2, 10.9, 37.5),
      stop('Amed', 'Snorkelen en duiken', 3, 40, 41.3, true),
      stop('Gili Air', 'Strand, snorkelen met schildpadden', 4, 61.5, 42.4, true),
      stop('Kuta, Lombok', 'Surfles en strand', 5, 71.6, 71.1, true),
      stop('Sanur', 'Terug op Bali, strand', 2, 20.4, 61, true),
    ],
  },
];

export const VERTREKDAGEN = [
  { dag: 'do 8 juli', prijs: 930 },
  { dag: 'vr 9 juli', prijs: 960 },
  { dag: 'za 10 juli', prijs: 945, gepland: true },
  { dag: 'zo 11 juli', prijs: 970 },
  { dag: 'ma 12 juli', prijs: 890 },
];

export const VLUCHTEN = [
  { prijs: 890, vertrek: 'ma 12 juli', overstap: '1 overstap, 2 u 10', reistijd: '15 u 40', door: 'Claude', oordeel: 'Goedkoopste', voldoet: true },
  { prijs: 930, vertrek: 'do 8 juli', overstap: '1 overstap, 1 u 45', reistijd: '15 u 05', door: 'Claude', oordeel: 'Voldoet', voldoet: true },
  { prijs: 945, vertrek: 'za 10 juli', overstap: 'Direct', reistijd: '11 u 30', door: 'Link van C', oordeel: 'Voldoet', voldoet: true },
  { prijs: 815, vertrek: 'do 8 juli', overstap: '1 overstap, 5 u 20', reistijd: '19 u 10', door: 'Link van B', oordeel: 'Overstap te lang', voldoet: false },
];
