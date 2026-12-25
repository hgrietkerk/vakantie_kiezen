import { Link, useNavigate } from 'react-router-dom';
import type { Plek } from '../lib/plaatsen';
import { usePlanner } from '../lib/planner';
import type { Keuzestap } from '../lib/usePlaatsKiezen';

function Bevestigen({ plek, sluit }: { plek: Plek; sluit: () => void }) {
  const { bestaande, voegToe } = usePlanner();
  const navigate = useNavigate();
  const al = bestaande(plek);
  const toevoegen = () => {
    voegToe(plek);
    sluit();
    // Daar komt meteen de vraag of Claude aan de slag mag.
    navigate(`/locatie/${plek.id}`, { state: { vraagUitzoeken: true } });
  };

  return (
    <section className="paneel">
      <div className="stapel-2">
        <h2>Bedoel je deze plaats?</h2>
        <span>{[plek.naam, plek.streek, plek.land].filter(Boolean).join(', ')}</span>
      </div>
      {al && <p>{al.naam} staat al op jullie lijst.</p>}
      <div className="knoppen">
        {al ? (
          <Link to={`/locatie/${al.id}`} className="knop knop--accent knop--groei">Bekijk {al.naam}</Link>
        ) : (
          <button type="button" className="knop knop--accent knop--groei" onClick={toevoegen}>Ja, voeg toe</button>
        )}
        <button type="button" className="knop" onClick={sluit}>Nee, andere plek</button>
      </div>
    </section>
  );
}

/** Wat er bij de gekozen plek op de kaart te doen is. */
export function PlaatsPaneel({ stand, sluit }: { stand: Keuzestap; sluit: () => void }) {
  if (stand.stap === 'rust') return null;
  if (stand.stap === 'gekozen') return <Bevestigen key={stand.plek.id} plek={stand.plek} sluit={sluit} />;
  return (
    <div className="paneel" role="status">
      {stand.stap === 'zoekt' ? 'Plaats opzoeken…' : stand.tekst}
      {stand.stap === 'melding' && <button type="button" className="knop" onClick={sluit}>Sluiten</button>}
    </div>
  );
}
