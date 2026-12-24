# Waarheen?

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
- `src/data/voorbeeld.ts` – alle voorbeeldgegevens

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

Bedragen, vluchten en het uitzoekwerk van Claude zijn nog voorbeelden. Zelf toegevoegde plaatsen hebben die
gegevens nog niet.
