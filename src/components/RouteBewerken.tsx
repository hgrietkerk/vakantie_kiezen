import { useState } from 'react';
import type { Route, Stop, Vervoermiddel } from '../data/types';
import { VERVOER } from '../lib/opslag';
import { usePlanner } from '../lib/planner';
import { ritNaar } from '../lib/rit';
import { metVervoer, verplaats } from '../lib/route';
import { aantal } from '../lib/tekst';
import { RitTekst } from './Ritregel';
import { VervoerIcoon, VERVOERNAAM } from './Vervoer';
import { Zoeken } from './Zoeken';

const PIJL = { op: 'M8 14V3M3 8l5-5 5 5', neer: 'M8 2v11M3 8l5 5 5-5' };

function Pijl({ richting }: { richting: keyof typeof PIJL }) {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
      <path d={PIJL[richting]} fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

/** Knoppen om een stop langer, korter, eerder of later te maken, of weg te halen. */
export function StopKnoppen({ route: { id, stops }, i }: { route: Route; i: number }) {
  const { zetStops } = usePlanner();
  const { naam, nachten } = stops[i];
  const zetNachten = (n: number) => zetStops(id, stops.map((s, j) => (j === i ? { ...s, nachten: n } : s)));
  const zonder = () => zetStops(id, metVervoer(stops, stops.filter((_, j) => j !== i)));
  return (
    <div className="stop__knoppen">
      <div className="stop__nachten">
        <button type="button" className="vierkant vierkant--44" aria-label={`Nacht minder in ${naam}`} disabled={nachten < 2} onClick={() => zetNachten(nachten - 1)}>−</button>
        <span>{aantal(nachten, 'nacht', 'nachten')}</span>
        <button type="button" className="vierkant vierkant--44" aria-label={`Nacht meer in ${naam}`} disabled={nachten > 98} onClick={() => zetNachten(nachten + 1)}>+</button>
      </div>
      <div className="stop__volgorde">
        <button type="button" className="vierkant vierkant--44" aria-label={`${naam} eerder`} disabled={i === 0} onClick={() => zetStops(id, verplaats(stops, i, i - 1))}>
          <Pijl richting="op" />
        </button>
        <button type="button" className="vierkant vierkant--44" aria-label={`${naam} later`} disabled={i === stops.length - 1} onClick={() => zetStops(id, verplaats(stops, i, i + 1))}>
          <Pijl richting="neer" />
        </button>
        <button type="button" className="vierkant vierkant--44" aria-label={`${naam} weghalen`} disabled={stops.length < 2} onClick={zonder}>×</button>
      </div>
    </div>
  );
}

/** Het vervoer van de vorige stop naar deze. */
export function VervoerKeuze({ route: { id, stops }, i }: { route: Route; i: number }) {
  const { zetStops } = usePlanner();
  const { naam, vervoer } = stops[i];
  const rit = ritNaar(stops[i], stops[i - 1]);
  return (
    <div className="vervoerregel">
      <label className="vervoerkeuze">
        <VervoerIcoon vervoer={vervoer} />
        <span className="verborgen">Vervoer naar {naam}</span>
        <select
          value={vervoer}
          onChange={(e) => zetStops(id, stops.map((s, j) => (j === i ? { ...s, vervoer: e.target.value as Vervoermiddel } : s)))}
        >
          {VERVOER.map((v) => <option key={v} value={v}>{VERVOERNAAM[v]}</option>)}
        </select>
      </label>
      {rit && <RitTekst rit={rit} />}
    </div>
  );
}

const MAX_STOPS = 40;

export function StopToevoegen({ route: { id, stops } }: { route: Route }) {
  const { zetStops } = usePlanner();
  const [open, setOpen] = useState(false);
  if (stops.length >= MAX_STOPS) return null;
  if (!open) return <div><button type="button" className="knop" onClick={() => setOpen(true)}>Stop toevoegen</button></div>;
  return (
    <div className="stopzoeker">
      <Zoeken
        label="Welke plaats wil je toevoegen?"
        begin={() => {}}
        kies={({ naam, streek, land, lat, lon }) => {
          const nieuw: Stop = {
            naam, wat: [streek, land].filter(Boolean).join(', '), nachten: 1, aanZee: false, lat, lon,
            vervoer: stops[stops.length - 1].vervoer,
          };
          zetStops(id, metVervoer(stops, [...stops, nieuw]));
          setOpen(false);
        }}
      />
      <button type="button" className="knop" onClick={() => setOpen(false)}>Annuleren</button>
    </div>
  );
}

/** Wie de route aanpaste, met de weg terug naar het voorstel. */
export function RouteHerkomst({ route: { id, door } }: { route: Route }) {
  const { naam, herstelRoute, plaatsen } = usePlanner();
  const plaats = plaatsen.find((p) => p.id === id);
  const voorstel = plaats && 'totaal' in plaats && plaats.onderzoek.heeftRoute;
  if (!door) return <span className="grijs">Voorstel van Vakantiekiezer. Iedereen kan de route aanpassen.</span>;
  return (
    <span className="grijs">
      Laatst aangepast door {naam(door)}. De kosten horen nog bij het oorspronkelijke voorstel.{' '}
      {voorstel && <button type="button" className="tekstknop" onClick={() => herstelRoute(id)}>Voorstel terugzetten</button>}
    </span>
  );
}
