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
of het hele land. Die keuze bepaalt het reisplan en telt mee in de kosten. Dat loopt via Netlify AI Gateway en kost Netlify-tegoed; een eigen
sleutel is niet nodig. `netlify/lib/opslag.mts` begrenst het aantal plaatsen per dag. Het verbruik per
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

## Nog niet af

Claude kan nog geen reisroutes voorstellen, dus het scherm Reisroutes is leeg. Het scherm om een route aan te
passen is er wel al. Vluchtprijzen zijn schattingen.
