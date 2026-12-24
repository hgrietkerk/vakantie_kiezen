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

Er is nog geen backend: bedragen, vluchten en het uitzoekwerk van Claude zijn voorbeelden, en
stemmen, instellingen en routes gaan verloren bij het herladen. De server moet onbekende paden
doorsturen naar `index.html`.
