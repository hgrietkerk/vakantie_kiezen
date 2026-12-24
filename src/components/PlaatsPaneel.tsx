import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { NIVEAU, plekOp, type Plek } from '../lib/plaatsen';
import { usePlanner } from '../lib/planner';
import { ZOEKFOUT, type Keuzestap } from '../lib/usePlaatsKiezen';

function Bevestigen({ plek, begin, sluit }: { plek: Plek; begin: boolean; sluit: () => void }) {
  const { bestaande, voegToe } = usePlanner();
  const [heelLand, setHeelLand] = useState(begin && plek.land !== '');
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState(false);
  const al = heelLand ? bestaande({ id: '', naam: plek.land, land: '' }) : bestaande(plek);

  const toevoegen = async (e: FormEvent) => {
    e.preventDefault();
    setBezig(true);
    setFout(false);
    try {
      const keuze = heelLand ? await plekOp(plek.lat, plek.lon, NIVEAU.land) : plek;
      if (!keuze) throw new Error('Land niet gevonden');
      if (!bestaande(keuze)) voegToe(keuze);
      sluit();
    } catch (f) {
      console.error(f);
      setFout(true);
      setBezig(false);
    }
  };

  return (
    <form className="paneel" onSubmit={toevoegen}>
      <div className="stapel-2">
        <h2>Bedoel je deze plaats?</h2>
        <span>{[plek.naam, plek.streek, plek.land].filter(Boolean).join(', ')}</span>
      </div>
      {plek.land && (
        <fieldset>
          <legend>Wat wil je toevoegen?</legend>
          <label className="gebied">
            <input type="radio" name="gebied" checked={!heelLand} onChange={() => setHeelLand(false)} />
            <span>
              <strong>Alleen {plek.naam}</strong>
              <small>Deze plaats en omgeving</small>
            </span>
          </label>
          <label className="gebied">
            <input type="radio" name="gebied" checked={heelLand} onChange={() => setHeelLand(true)} />
            <span>
              <strong>Rondreis door {plek.land}</strong>
              <small>Het hele land</small>
            </span>
          </label>
        </fieldset>
      )}
      {fout && <p role="alert">{ZOEKFOUT}</p>}
      {al && <p>{al.naam} staat al op jullie lijst.</p>}
      <div className="knoppen">
        {al ? (
          <Link to={`/locatie/${al.id}`} className="knop knop--accent knop--groei">Bekijk {al.naam}</Link>
        ) : (
          <button type="submit" className="knop knop--accent knop--groei" disabled={bezig}>
            {bezig ? 'Toevoegen…' : 'Ja, voeg toe'}
          </button>
        )}
        <button type="button" className="knop" onClick={sluit}>Nee, andere plek</button>
      </div>
    </form>
  );
}

/** Wat er bij de gekozen plek op de kaart te doen is. */
export function PlaatsPaneel({ stand, sluit }: { stand: Keuzestap; sluit: () => void }) {
  if (stand.stap === 'rust') return null;
  if (stand.stap === 'gekozen') return <Bevestigen key={stand.plek.id} plek={stand.plek} begin={stand.heelLand} sluit={sluit} />;
  return (
    <div className="paneel" role="status">
      {stand.stap === 'zoekt' ? 'Plaats opzoeken…' : stand.tekst}
      {stand.stap === 'melding' && <button type="button" className="knop" onClick={sluit}>Sluiten</button>}
    </div>
  );
}
