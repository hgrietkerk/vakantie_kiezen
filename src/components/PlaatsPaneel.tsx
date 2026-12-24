import { Link, useNavigate } from 'react-router-dom';
import type { Gebied } from '../lib/opslag';
import { usePlanner } from '../lib/planner';

export type Paneel = 'bevestigen' | 'uitzoeken';

function Bevestigen() {
  const navigate = useNavigate();
  const { startUitzoeken } = usePlanner();
  return (
    <form
      className="paneel paneel--bevestigen"
      onSubmit={(e) => {
        e.preventDefault();
        startUitzoeken(new FormData(e.currentTarget).get('gebied') as Gebied);
        navigate('/uitzoeken');
      }}
    >
      <div className="stapel-2">
        <h2>Bedoel je deze plaats?</h2>
        <span>La Fortuna, Costa Rica</span>
      </div>
      <fieldset>
        <legend>Wat moet Claude uitzoeken?</legend>
        <label className="gebied">
          <input type="radio" name="gebied" value="land" defaultChecked />
          <span>
            <strong>Rondreis door Costa Rica</strong>
            <small>Het hele land</small>
          </span>
        </label>
        <label className="gebied">
          <input type="radio" name="gebied" value="plaats" />
          <span>
            <strong>Alleen La Fortuna</strong>
            <small>Deze plaats en omgeving</small>
          </span>
        </label>
      </fieldset>
      <div className="knoppen">
        <button type="submit" className="knop knop--accent knop--groei">Ja, zoek uit</button>
        <Link to="/" className="knop">Nee, andere plek</Link>
      </div>
    </form>
  );
}

const STAPPEN = [
  { naam: 'Goedkoopste vlucht', uitleg: 'Gevonden: € 890 p.p.', stand: 'klaar' },
  { naam: 'Highlights voor tieners', uitleg: '6 gevonden: avontuur, strand, natuur', stand: 'klaar' },
  { naam: 'Overnachten', uitleg: 'Eenvoudige hotels vergelijken', stand: 'bezig' },
  { naam: 'Vervoer', uitleg: 'Wacht', stand: 'wacht' },
  { naam: 'Eten', uitleg: 'Wacht', stand: 'wacht' },
] as const;

function StapIcoon({ stand }: { stand: (typeof STAPPEN)[number]['stand'] }) {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none">
      {stand === 'klaar' && <path d="M5 10.5l3.2 3.2L15 7" stroke="var(--inkt)" strokeWidth="2" />}
      {stand === 'bezig' && <circle cx="10" cy="10" r="7" stroke="var(--accent)" strokeWidth="2.5" strokeDasharray="30 14" />}
      {stand === 'wacht' && <circle cx="10" cy="10" r="7" stroke="var(--wacht)" strokeWidth="1.5" />}
    </svg>
  );
}

function Uitzoeken() {
  return (
    <div className="paneel paneel--uitzoeken">
      <div className="stapel-2">
        <h2>Claude zoekt Costa Rica uit</h2>
        <small>Je kunt intussen verder kijken op de kaart.</small>
      </div>
      <ul className="stappen">
        {STAPPEN.map((s) => (
          <li key={s.naam}>
            <StapIcoon stand={s.stand} />
            <span>
              <strong>{s.naam}</strong>
              <small>{s.uitleg}</small>
            </span>
          </li>
        ))}
      </ul>
      <Link to="/locatie/cr" className="knop">Bekijk wat er al is</Link>
    </div>
  );
}

export const PlaatsPaneel = ({ soort }: { soort: Paneel }) =>
  soort === 'bevestigen' ? <Bevestigen /> : <Uitzoeken />;
