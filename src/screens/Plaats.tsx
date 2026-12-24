import { Link, useNavigate } from 'react-router-dom';
import { MobielScherm, Pagina } from '../components/Pagina';
import { StemKnop } from '../components/StemKnop';
import type { Plaats as PlaatsType } from '../data/types';
import { useMobiel } from '../lib/useMobiel';
import { usePlanner } from '../lib/planner';
import { Stemmen } from './Locatie';

/** Een plaats die het gezin zelf heeft toegevoegd. */
export function Plaats({ plaats: p }: { plaats: PlaatsType }) {
  const mobiel = useMobiel();
  const navigate = useNavigate();
  const { naam, verwijder, stemmen } = usePlanner();

  const weg = () => {
    const n = stemmen[p.id].length;
    if (!window.confirm(`${p.naam} verwijderen${n ? ', met alle stemmen' : ''}?`)) return;
    navigate('/');
    verwijder(p.id);
  };

  const uitleg = (
    <section className="tip">
      <h2>Nog niet uitgezocht</h2>
      <p>Prijzen, vluchten en activiteiten zijn van deze plaats nog niet bekend. Stemmen kan al wel.</p>
    </section>
  );
  const verwijderen = <button type="button" className="knop" onClick={weg}>Verwijderen</button>;
  const herkomst = `${p.land ? `${p.land}. ` : ''}Toegevoegd door ${naam(p.door)}.`;

  if (mobiel) {
    return (
      <MobielScherm titel={p.naam} tab="kaart">
        <header className="m-locatiekop">
          <Link to="/">Terug naar de kaart</Link>
          <div>
            <h1>{p.naam}</h1>
            <StemKnop id={p.id} toon="aantal" />
          </div>
          <span className="grijs">{herkomst}</span>
        </header>
        <div className="m-plaats">{uitleg}</div>
        <div className="m-acties">{verwijderen}</div>
      </MobielScherm>
    );
  }
  return (
    <Pagina titel={p.naam} tab="kaart">
      <div className="tussen tussen--onder">
        <div className="stapel-4">
          <Link to="/" className="terug">Terug naar de kaart</Link>
          <h1 className="titel-groot">{p.naam}</h1>
          <span className="grijs">{herkomst}</span>
        </div>
        {verwijderen}
      </div>
      <div className="kolommen">
        <div className="hoofd">{uitleg}</div>
        <aside className="zij zij--440"><Stemmen id={p.id} /></aside>
      </div>
    </Pagina>
  );
}
