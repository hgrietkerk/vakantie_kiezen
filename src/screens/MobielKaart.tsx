import { Link } from 'react-router-dom';
import wereld from '../assets/wereld.webp';
import { MobielScherm } from '../components/Pagina';
import { PlaatsPaneel, type Paneel } from '../components/PlaatsPaneel';
import { StemKnop } from '../components/StemKnop';
import { NIEUW_ID } from '../data/voorbeeld';
import { KAARTLOCATIES, usePlanner, vindLocatie } from '../lib/planner';
import { datum, duurTekst, euro, spelingTekst } from '../lib/tekst';

export function MobielKaart({ paneel }: { paneel?: Paneel }) {
  const { reis, bezig } = usePlanner();
  const locaties = [...KAARTLOCATIES].sort((a, b) => a.totaal - b.totaal);
  if (bezig) locaties.push(vindLocatie(NIEUW_ID)!);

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
        <div>
          <img src={wereld} alt="Wereldkaart" />
          {KAARTLOCATIES.map((l) => (
            <Link
              key={l.id}
              to={`/locatie/${l.id}`}
              aria-label={`${l.naam}, ${euro(l.totaal)}`}
              style={{ left: `${l.kaart.x}%`, top: `${l.kaart.mobielY ?? l.kaart.y}%` }}
            >
              <span>{euro(l.totaal)}</span>
            </Link>
          ))}
        </div>
      </div>
      {paneel ? (
        <PlaatsPaneel soort={paneel} />
      ) : (
        <section className="m-locaties">
          <Link to={bezig ? '/uitzoeken' : '/bevestigen'} className="knop knop--accent">Locatie toevoegen</Link>
          {locaties.map((l) => (
            <div key={l.id} className="m-locatie">
              <Link to={`/locatie/${l.id}`}>
                <span className="stapel">
                  <strong>{l.naam}</strong>
                  <small>Vlucht {euro(l.vlucht)} p.p.</small>
                </span>
                {l.id === NIEUW_ID ? <span className="bezig">Bezig</span> : <strong className="m-locatie__prijs">{euro(l.totaal)}</strong>}
              </Link>
              <StemKnop id={l.id} toon="aantal" />
            </div>
          ))}
        </section>
      )}
    </MobielScherm>
  );
}
