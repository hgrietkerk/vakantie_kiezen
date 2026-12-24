import { Link } from 'react-router-dom';
import { MobielScherm, Pagina } from '../components/Pagina';
import { StemKnop } from '../components/StemKnop';
import { PlaatsActies, Zoekmelding } from '../components/Uitzoeken';
import { Weer } from '../components/Weer';
import type { Plaats as PlaatsType } from '../data/types';
import { usePlanner } from '../lib/planner';
import { useMobiel } from '../lib/useMobiel';
import { Stemmen } from './Locatie';

/** Een plaats die het gezin zelf heeft toegevoegd en die nog niet is uitgezocht. */
export function Plaats({ plaats: p }: { plaats: PlaatsType }) {
  const mobiel = useMobiel();
  const { naam } = usePlanner();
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
        <div className="m-plaats stapel-24"><Zoekmelding id={p.id} /><Weer plaats={p} /></div>
        <div className="m-acties"><PlaatsActies plaats={p} /></div>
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
        <div className="knoppen"><PlaatsActies plaats={p} /></div>
      </div>
      <div className="kolommen">
        <div className="hoofd stapel-24"><Zoekmelding id={p.id} /><Weer plaats={p} /></div>
        <aside className="zij zij--440"><Stemmen id={p.id} /></aside>
      </div>
    </Pagina>
  );
}
