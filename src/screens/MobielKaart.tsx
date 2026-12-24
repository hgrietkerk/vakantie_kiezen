import { Link } from 'react-router-dom';
import { KaartVak } from '../components/KaartVak';
import { MobielScherm } from '../components/Pagina';
import { PlaatsPaneel } from '../components/PlaatsPaneel';
import { StemKnop } from '../components/StemKnop';
import { Zoeken } from '../components/Zoeken';
import type { Locatie, Plaats } from '../data/types';
import { LOCATIES } from '../data/voorbeeld';
import { usePlanner } from '../lib/planner';
import { datum, duurTekst, euro, spelingTekst } from '../lib/tekst';
import { usePlaatsKiezen } from '../lib/usePlaatsKiezen';

export function MobielKaart() {
  const { reis, plaatsen } = usePlanner();
  const { stand, plek, volg, klik, kies, sluit } = usePlaatsKiezen();
  const locaties: (Plaats | Locatie)[] = [...[...LOCATIES].sort((a, b) => a.totaal - b.totaal), ...plaatsen];

  return (
    <MobielScherm titel="Kaart" tab="kaart">
      <header className="m-kop">
        <h1>Waarheen?</h1>
        <Link to="/instellingen">
          <strong>{datum(reis.vertrek, 0, { day: 'numeric', month: 'long' })} {reis.speling > 0 && spelingTekst(reis.speling)}</strong>
          <span>{duurTekst(reis.dagen)}</span>
          <span>{reis.personen} pers.</span>
        </Link>
      </header>
      <div className="m-wereld">
        <KaartVak klein plek={plek} volg={volg} opKlik={klik} />
      </div>
      {stand.stap !== 'rust' ? (
        <PlaatsPaneel stand={stand} sluit={sluit} />
      ) : (
        <section className="m-locaties">
          <Zoeken kies={kies} begin={sluit} />
          {locaties.map((l) => (
            <div key={l.id} className="m-locatie">
              <Link to={`/locatie/${l.id}`}>
                <span className="stapel">
                  <strong>{l.naam}</strong>
                  <small>{'totaal' in l ? `Vlucht ${euro(l.vlucht)} p.p.` : l.land || 'Hele land'}</small>
                </span>
                {'totaal' in l ? <strong className="m-locatie__prijs">{euro(l.totaal)}</strong> : <span className="bezig">Nieuw</span>}
              </Link>
              <StemKnop id={l.id} toon="aantal" />
            </div>
          ))}
        </section>
      )}
    </MobielScherm>
  );
}
