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

Alles staat in Netlify Blobs. Elk gegeven heeft een eigen sleutel, zodat gelijktijdige wijzigingen elkaar niet
overschrijven. Stores ontstaan vanzelf bij de eerste keer bewaren:

- `vakantieplanner-gezinnen` – gezinnen met hun deelnemers en code, en welke vakanties ze hebben
- `vakantieplanner` – de eerste vakantie; die gebruikt de store van voordat er meer vakanties waren
- `vakantieplanner-v-<id>` – elke volgende vakantie

`/api/gezin` (`netlify/functions/gezin.mts`) gaat over gezinnen en vakanties, `/api/planner` over de plaatsen, stemmen en
routes van één vakantie. Welke wijzigingen geldig zijn staat in `src/lib/gezinnen.ts` en `src/lib/opslag.ts`. Previews hebben
eigen stores. `npm run dev` gebruikt lokale stores in `.netlify/`.

## Gezinnen en toegang

Elk gezin heeft een korte code, drie letters en twee cijfers, die op ieder apparaat één keer wordt ingevuld. `/api/aanmelden`
wisselt die in voor een lange sleutel, die het apparaat bewaart en met elk verzoek meestuurt. Na tien verkeerde codes in een uur
kan niemand zich aanmelden; aangemelde apparaten merken daar niets van. `netlify/lib/gezinnen.mts` zoekt bij de sleutel het
gezin en laat alleen de vakanties van dat gezin toe. Een nieuwe code vervangt ook de sleutel. Zolang het eerste gezin nog geen code heeft, komt
iedereen zonder code daar uit; daarom kan er pas een tweede gezin bij als die code er is.

De bovenste op de ledenlijst is de beheerder van het gezin en kan vakanties en plaatsen verwijderen. Wie van het gezin iemand is, kiest het apparaat zelf: tussen
gezinnen is de scheiding hard, binnen een gezin voorkomt ze alleen vergissingen. Heeft het eerste
gezin een code, dan is een wachtwoord op de productiesite niet nodig. Laat het wel op de previews staan: die beginnen zonder code.

## App beheren

Op `/app-beheer` staan het uitzoeken (betaalwijze, verbruik en maxima per API) en de gezinnen. Dat kan alleen vanuit het eerste
gezin en met een pincode van zes cijfers; de server controleert die bij elke wijziging, zie `netlify/lib/pincode.mts`. De eerste
pincode kiest de bovenste van het eerste gezin in de app. Diens naam blijft daarna de gebruikersnaam. Na vijf fouten gaat het
aanmelden een kwartier dicht. Pincode kwijt? Verwijder in Netlify Blobs de sleutel `appbeheer` in `vakantieplanner-gezinnen`.

Is de code van het eerste gezin kwijt, dan staat die in Netlify Blobs, in `vakantieplanner-gezinnen` onder `gezinnen/eerste`.

## Gebied

Een vakantie gaat over de hele wereld, Europa of gekozen landen, zie `src/lib/gebied.ts`. Dat bepaalt wat de kaart laat zien,
waarbinnen het zoeken blijft en welke opdracht er naar het uitzoeken gaat. Buiten “hele wereld” kan de reis ook met de auto of trein.

## Kaart en zoeken

De kaart komt van [OpenFreeMap](https://openfreemap.org), het zoeken van
[Nominatim](https://operations.osmfoundation.org/policies/nominatim/) (OpenStreetMap). Beide zijn gratis en
zonder sleutel. Nominatim staat één verzoek per seconde toe; `src/lib/plaatsen.ts` houdt zich daaraan.

## Uitzoeken door Claude

`netlify/functions/uitzoeken.mts` laat Claude op de achtergrond op internet zoeken naar activiteiten en
prijzen van een toegevoegde plaats. Vooraf kiest het gezin hoe ver de reis gaat: alleen de plaats, de regio
of het hele land. Die keuze bepaalt het reisplan en telt mee in de kosten. 
Bij App beheren staat waar het van betaald wordt: het Netlify-tegoed (via Netlify AI Gateway) of een eigen API-sleutel,
rechtstreeks bij Anthropic. Die sleutel staat als geheime omgevingsvariabele `CLAUDE_API_KEY` in Netlify, nooit in de code.
`netlify/lib/opslag.mts` begrenst per betaalwijze het aantal plaatsen per dag en per maand voor alle gezinnen samen; de aantallen zijn in te stellen bij App beheren,
met `LIMIET` in `src/lib/opslag.ts` als begin. Wat elke zoekopdracht naar schatting kost, staat in `vakantieplanner-kosten`; de tarieven staan in `netlify/lib/claude.mts`.
Andere gezinnen dan het eerste hebben daarnaast een eigen maximum per maand. Het verbruik per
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

## Overzicht reisdoelen

Op `/beheer` staan alle plaatsen met hun kosten en het aantal locaties op de route. Iedereen kan er de naam van een plaats wijzigen; krijgt die de naam van
het land, dan wordt het een reis door het hele land. De beheerder van het
gezin kan er meer plaatsen tegelijk verwijderen.

## Reisroutes

Bij een rondreis kan het gezin invullen waar het langs wil, ook in een ander land. Die wens gaat mee met de zoekopdracht.
Is er al een route, dan rekent “Zoek opnieuw uit” de ingestelde route door, met dezelfde stops en hetzelfde vervoer; wat het gezin
verder wil veranderen kan erbij. De uitkomst vervangt daarna de aangepaste route.

Bij het uitzoeken hoort een route: de stops met nachten, plek en vervoer. Die staat op de kaart bij Vergelijken reisroutes. Een klik op een
plaats op die kaart of in de lijst opent de uitleg over die stop.
Past iemand hem aan, dan wordt de eigen versie bewaard naast het voorstel; de kosten rekenen met het voorstel.

Per vakantie staat vast hoeveel uur het gezin hooguit rijdt op een dag, standaard 6. Het uitzoeken plant daar overnachtingen onderweg
voor, met de eigen auto ook op de weg van en naar huis. De route toont per autorit de afstand en de rijtijd uit het onderzoek; is de
volgorde veranderd of de route ouder, dan is dat een schatting op basis van de afstand hemelsbreed, zie `src/lib/rit.ts`.

## Nog niet af

Vluchtprijzen zijn schattingen.
