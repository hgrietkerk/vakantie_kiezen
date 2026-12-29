import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Keuze } from '../components/Keuze';
import { Teller } from '../components/Teller';
import type { Reis } from '../data/types';
import { useGezin } from '../lib/gezin';
import type { Vakantie } from '../lib/gezinnen';
import { LAND_IDS, LANDEN, type Gebied, type LandId } from '../lib/gebied';
import { MIN_DAGEN } from '../lib/opslag';
import { MAX_RIJUREN, maxRijuren, MIN_RIJUREN, urenTekst } from '../lib/rit';
import { aantal, dagenTekst, duurTekst, nachtenTekst, spelingTekst, vluchtPeriode } from '../lib/tekst';

interface Props {
  kop: string;
  begin: Omit<Vakantie, 'id'> & { reis: Reis };
  /** Gooit een fout als bewaren niet lukt. */
  bewaar: (v: Omit<Vakantie, 'id'> & { reis: Reis }) => Promise<void>;
  knop: string;
  /** Waar Annuleren heen gaat. */
  terug: string;
}

const DICHTBIJ: LandId[] = ['nl', 'be', 'de', 'fr-noord'];
type Soort = 'wereld' | 'europa' | 'landen';

/** Naam, gebied, datum en gezelschap van een vakantie: voor een nieuwe en om te wijzigen. */
export function VakantieFormulier({ kop, begin, bewaar, knop, terug }: Props) {
  const { ik, naam: naamVan } = useGezin();
  const [naam, setNaam] = useState(begin.naam);
  const [soort, setSoort] = useState<Soort>(typeof begin.gebied === 'string' ? begin.gebied : 'landen');
  const [landen, setLanden] = useState<LandId[]>(typeof begin.gebied === 'string' ? DICHTBIJ : begin.gebied);
  const [reis, setReis] = useState(begin.reis);
  const [stand, setStand] = useState<'rust' | 'bezig' | 'fout' | 'geenLand'>('rust');
  const zet = (deel: Partial<Reis>) => setReis((c) => ({ ...c, ...deel }));
  const ver = soort === 'wereld';

  const opslaan = async (e: FormEvent) => {
    e.preventDefault();
    if (stand === 'bezig') return;
    if (soort === 'landen' && !landen.length) return setStand('geenLand');
    setStand('bezig');
    const gebied: Gebied = soort === 'landen' ? landen : soort;
    try {
      await bewaar({ naam: naam.trim(), gebied, reis });
    } catch (f) {
      console.error(f);
      setStand('fout');
    }
  };

  return (
    <main>
      <form className="instellingen" onSubmit={opslaan}>
        <h1>{kop}</h1>
        <span className="ik-regel">Jij bent {ik && naamVan(ik)}.</span>
        <label className="stapel-8">
          <span>Naam van de vakantie</span>
          <input className="veld" type="text" autoComplete="off" maxLength={40} required placeholder="Bijvoorbeeld: Mei 2027" value={naam} onChange={(e) => setNaam(e.target.value)} />
        </label>
        <div className="stapel-8">
          <h2>Waar mag de vakantie heen gaan?</h2>
          <Keuze
            variant="vullend"
            opties={[
              { waarde: 'wereld', label: 'Hele wereld' },
              { waarde: 'europa', label: 'Europa' },
              { waarde: 'landen', label: 'Kies landen' },
            ]}
            waarde={soort}
            kies={(s) => {
              setSoort(s);
              setStand('rust');
            }}
          />
          {soort === 'landen' && (
            <fieldset className="landen">
              <legend className="verborgen">Landen</legend>
              {LAND_IDS.map((l) => (
                <label key={l}>
                  <input
                    type="checkbox"
                    checked={landen.includes(l)}
                    onChange={() => {
                      setLanden(landen.includes(l) ? landen.filter((x) => x !== l) : [...landen, l]);
                      setStand('rust');
                    }}
                  />
                  {LANDEN[l].naam}
                </label>
              ))}
            </fieldset>
          )}
          <small>{ver ? 'Vakantiekiezer rekent met vliegen vanaf Amsterdam.' : 'De kaart en het zoeken blijven binnen dit gebied. Vakantiekiezer kijkt ook naar de auto en de trein, vanaf Amsterdam.'}</small>
          {stand === 'geenLand' && <p role="alert">Kies minstens één land.</p>}
        </div>
        <div className="stapel-8">
          <label htmlFor="datum">Vertrekdatum</label>
          <input id="datum" type="date" className="veld" required value={reis.vertrek} onChange={(e) => zet({ vertrek: e.target.value })} />
        </div>
        <div className="stapel-8">
          <h2>Hoeveel speling heb je met vertrekken?</h2>
          <Keuze
            variant="vullend"
            opties={[0, 1, 2, 3].map((n) => ({ waarde: n, label: spelingTekst(n) }))}
            waarde={reis.speling}
            kies={(speling) => zet({ speling })}
          />
        </div>
        <div className="stapel-8">
          <h2>Hoeveel nachten?</h2>
          <Keuze
            variant="vullend"
            opties={[3, 7, 14, 21, 28].map((n) => ({ waarde: n + 1, label: n % 7 ? nachtenTekst(n) : aantal(n / 7, 'week', 'weken') }))}
            waarde={reis.dagen}
            kies={(dagen) => zet({ dagen })}
          />
          <Teller
            waarde={reis.dagen}
            min={MIN_DAGEN}
            max={42}
            tekst={duurTekst(reis.dagen)}
            minderLabel="Nacht minder"
            meerLabel="Nacht meer"
            zet={(dagen) => zet({ dagen })}
          />
        </div>
        <div className="stapel-8">
          <h2>Reizigers</h2>
          <Teller
            waarde={reis.personen}
            min={1}
            max={9}
            tekst={aantal(reis.personen, 'persoon', 'personen')}
            minderLabel="Reiziger minder"
            meerLabel="Reiziger meer"
            zet={(personen) => zet({ personen })}
          />
        </div>
        <div className="stapel-8">
          <h2>Hoelang wil je hooguit rijden op een dag?</h2>
          <Teller
            waarde={maxRijuren(reis)}
            min={MIN_RIJUREN}
            max={MAX_RIJUREN}
            tekst={urenTekst(maxRijuren(reis))}
            minderLabel="Uur minder rijden"
            meerLabel="Uur meer rijden"
            zet={(rijuren) => zet({ rijuren })}
          />
          <small>Zonder pauzes, voor de eigen auto en een huurauto. Is een rit langer, dan zoekt Vakantiekiezer een overnachting onderweg.</small>
        </div>
        {reis.vertrek && (
          <div className="tip tip--4" aria-live="polite">
            <strong>{ver ? 'Vluchtdagen' : 'Reisdagen'}</strong>
            <span>{duurTekst(reis.dagen)}, dus {dagenTekst(reis.dagen)} met de heen- en terugreis erbij</span>
            <span>Heen: {vluchtPeriode(reis, 0)}</span>
            <span>Terug: {vluchtPeriode(reis, reis.dagen - 1)}</span>
            {ver && <span>Direct, of 1 overstap van maximaal 3 uur</span>}
          </div>
        )}
        {stand === 'fout' && <p role="alert">Opslaan lukt nu niet. Probeer het zo nog eens.</p>}
        <div className="knoppen">
          <button type="submit" className="knop knop--accent knop--groei" disabled={stand === 'bezig'}>{stand === 'bezig' ? 'Bewaren…' : knop}</button>
          <Link to={terug} className="knop">Annuleren</Link>
        </div>
      </form>
    </main>
  );
}
