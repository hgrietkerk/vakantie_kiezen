import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Keuze } from '../components/Keuze';
import { useTitel } from '../components/Pagina';
import { Teller } from '../components/Teller';
import type { Reis } from '../data/types';
import { usePlanner } from '../lib/planner';
import { aantal, dagenTekst, duurTekst, spelingTekst, vluchtPeriode } from '../lib/tekst';

export function Instellingen() {
  useTitel('Reisinstellingen');
  const navigate = useNavigate();
  const { reis, zetReis, ik, naam } = usePlanner();
  const [concept, setConcept] = useState(reis);
  const zet = (deel: Partial<Reis>) => setConcept((c) => ({ ...c, ...deel }));

  const opslaan = (e: FormEvent) => {
    e.preventDefault();
    zetReis(concept);
    navigate('/');
  };

  return (
    <main>
      <form className="instellingen" onSubmit={opslaan}>
        <h1>Onze reis</h1>
        <span className="ik-regel">Jij bent {ik && naam(ik)}. <Link to="/gezin">Gezin aanpassen</Link></span>
        <div className="stapel-8">
          <label htmlFor="datum">Vertrekdatum</label>
          <input
            id="datum"
            type="date"
            className="veld"
            value={concept.vertrek}
            onChange={(e) => e.target.value && zet({ vertrek: e.target.value })}
          />
        </div>
        <div className="stapel-8">
          <h2>Hoeveel speling heb je voor de vlucht?</h2>
          <Keuze
            variant="vullend"
            opties={[0, 1, 2, 3].map((n) => ({ waarde: n, label: spelingTekst(n) }))}
            waarde={concept.speling}
            kies={(speling) => zet({ speling })}
          />
        </div>
        <div className="stapel-8">
          <h2>Reisduur</h2>
          <Keuze
            variant="vullend"
            opties={[7, 14, 21, 28].map((n) => ({ waarde: n, label: duurTekst(n) }))}
            waarde={concept.dagen}
            kies={(dagen) => zet({ dagen })}
          />
          <Teller
            waarde={concept.dagen}
            min={3}
            max={42}
            tekst={dagenTekst(concept.dagen)}
            minderLabel="Dag minder"
            meerLabel="Dag meer"
            zet={(dagen) => zet({ dagen })}
          />
        </div>
        <div className="stapel-8">
          <h2>Reizigers</h2>
          <Teller
            waarde={concept.personen}
            min={1}
            max={9}
            tekst={aantal(concept.personen, 'persoon', 'personen')}
            minderLabel="Reiziger minder"
            meerLabel="Reiziger meer"
            zet={(personen) => zet({ personen })}
          />
        </div>
        <div className="tip tip--4" aria-live="polite">
          <strong>Claude zoekt vluchten</strong>
          <span>Heen: {vluchtPeriode(concept, 0)}</span>
          <span>Terug: {vluchtPeriode(concept, concept.dagen)}</span>
          <span>Direct, of 1 overstap van maximaal 3 uur</span>
        </div>
        <div className="knoppen instellingen__knoppen">
          <button type="submit" className="knop knop--accent knop--groei">Opslaan en prijzen bijwerken</button>
          <Link to="/" className="knop">Annuleren</Link>
        </div>
      </form>
    </main>
  );
}
