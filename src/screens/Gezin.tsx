import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTitel } from '../components/Pagina';
import type { Gezinslid } from '../data/types';
import { GEZIN } from '../lib/opslag';
import { usePlanner } from '../lib/planner';

/** Kiezen wie je bent en de namen van het gezin invullen. */
export function Gezin({ terug }: { terug?: string }) {
  useTitel('Wie ben jij?');
  const navigate = useNavigate();
  const { ik, kiesIk, naam, zetNaam } = usePlanner();
  const [lid, setLid] = useState(ik);
  const [namen, setNamen] = useState<Partial<Record<Gezinslid, string>>>({});
  const huidig = (g: Gezinslid) => (naam(g) === g ? '' : naam(g));

  const opslaan = (e: FormEvent) => {
    e.preventDefault();
    if (!lid) return;
    for (const g of GEZIN) {
      const nieuw = namen[g]?.trim();
      if (nieuw !== undefined && nieuw !== huidig(g)) zetNaam(g, nieuw);
    }
    kiesIk(lid);
    if (terug) navigate(terug);
  };

  return (
    <main>
      <form className="instellingen" onSubmit={opslaan}>
        <div className="stapel-4">
          <h1>Wie ben jij?</h1>
          <span className="grijs">Kies jezelf. Je stemmen en wijzigingen komen op jouw naam.</span>
        </div>
        <fieldset className="leden">
          <legend className="verborgen">Gezinsleden</legend>
          {GEZIN.map((g) => (
            <div key={g} className="gebied">
              <input
                type="radio"
                name="lid"
                required
                checked={lid === g}
                aria-label={`Ik ben ${naam(g)}`}
                onChange={() => setLid(g)}
              />
              <input
                className="veld"
                type="text"
                maxLength={30}
                placeholder={`Naam van gezinslid ${g}`}
                aria-label={`Naam van gezinslid ${g}`}
                value={namen[g] ?? huidig(g)}
                onChange={(e) => setNamen({ ...namen, [g]: e.target.value })}
              />
            </div>
          ))}
        </fieldset>
        <div className="knoppen instellingen__knoppen">
          <button type="submit" className="knop knop--accent knop--groei">Opslaan</button>
        </div>
      </form>
    </main>
  );
}
