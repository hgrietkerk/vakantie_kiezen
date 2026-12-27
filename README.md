# Vakantiekiezer

Gezinsplanner om samen te bepalen waar en hoe we op vakantie gaan. Gebouwd met Vite, React en TypeScript.

```bash
npm install
npm run dev
```

`npm run build` controleert de types en bouwt naar `dist/`; `npm test` draait de tests.

## Opbouw

- `src/screens` – één bestand per scherm; `Mobiel*` is het telefoonontwerp (smaller dan 768px)
- `src/components` – gedeelde onderdelen
- `src/lib` – reisgegevens en stemmen (`planner.tsx`), routeberekening (`route.ts`), teksten
- `src/data/types.ts` – de gegevens waar de app mee werkt

## Opslag

Namen, stemmen, reisinstellingen, routes en toegevoegde plaatsen staan in Netlify Blobs. De functie
`netlify/functions/planner.mts` leest en bewaart ze via `/api/planner`; `src/lib/opslag.ts` bepaalt welke
wijzigingen geldig zijn. Elk gegeven heeft een eigen sleutel, zodat gelijktijdige wijzigingen elkaar niet
overschrijven. Productie gebruikt de store `vakantieplanner`; previews hebben een eigen store.
Stores ontstaan vanzelf bij de eerste keer bewaren. `npm run dev` gebruikt een lokale store in `.netlify/`.

De API heeft geen eigen inlog: wie de site kan openen, kan alles lezen en wijzigen. Zet daarom een
wachtwoord op het Netlify-project.

## Kaart en zoeken

De kaart komt van [OpenFreeMap](https://openfreemap.org), het zoeken van
[Nominatim](https://operations.osmfoundation.org/policies/nominatim/) (OpenStreetMap). Beide zijn gratis en
zonder sleutel. Nominatim staat één verzoek per seconde toe; `src/lib/plaatsen.ts` houdt zich daaraan.

## Uitzoeken door Claude

`netlify/functions/uitzoeken.mts` laat Claude op de achtergrond op internet zoeken naar activiteiten en
prijzen van een toegevoegde plaats. Vooraf kiest het gezin hoe ver de reis gaat: alleen de plaats, de regio
of het hele land. Die keuze bepaalt het reisplan en telt mee in de kosten. 
Op `/beheer` staat waar het van betaald wordt: het Netlify-tegoed (via Netlify AI Gateway) of een eigen API-sleutel,
rechtstreeks bij Anthropic. Die sleutel staat als geheime omgevingsvariabele `CLAUDE_API_KEY` in Netlify, nooit in de code.
`netlify/lib/opslag.mts` begrenst per betaalwijze het aantal plaatsen per dag en per maand; de aantallen staan in `LIMIET` in `src/lib/opslag.ts`. Het verbruik per
plaats staat in de functielogs. Voor elke kostenpost geeft Claude een eenvoudige, gemiddelde en luxe variant, met
aannames en bronnen; de keuze van het gezin telt mee in het totaal. Lokaal werkt dit alleen als het project aan Netlify is gekoppeld.

## Foto's

Claude kiest Wikipedia-artikelen die bij het reisplan passen; de browser haalt daarvan de hoofdfoto op, zie
`src/lib/foto.ts`. Is er geen, dan komt de foto van het artikel over de plaats zelf. De foto's zijn vrij te
gebruiken, maar de vermelding van maker en licentie eronder is verplicht.

## Weer

Het weer komt van [Open-Meteo](https://open-meteo.com): het gemiddelde van de reisperiode in de laatste vijf
jaar, zie `src/lib/weer.ts`. De browser vraagt het zelf op, zonder sleutel. Gratis voor niet-commercieel
gebruik; de bronvermelding onder de blokjes is verplicht.

## Beheer

Op `/beheer` staan alle plaatsen met hun kosten. Iedereen kan er de naam van een plaats wijzigen; krijgt die de naam van
het land, dan wordt het een reis door het hele land. Het eerste gezinslid op de lijst kan er meer plaatsen
tegelijk verwijderen; bij de anderen ontbreekt die knop. Dat voorkomt vergissingen en is geen beveiliging: iedereen met het
wachtwoord van de site kan zichzelf als dat gezinslid kiezen.

## Reisroutes

Bij een rondreis kan het gezin invullen waar het langs wil, ook in een ander land. Die wens gaat mee met de zoekopdracht.
Is er al een route, dan rekent “Zoek opnieuw uit” de ingestelde route door, met dezelfde stops en hetzelfde vervoer; wat het gezin
verder wil veranderen kan erbij. De uitkomst vervangt daarna de aangepaste route.

Bij het uitzoeken hoort een route: de stops met nachten, plek en vervoer. Die staat op de kaart bij Reisroutes.
Past iemand hem aan, dan wordt de eigen versie bewaard naast het voorstel; de kosten rekenen met het voorstel.

## Nog niet af

Vluchtprijzen zijn schattingen.
