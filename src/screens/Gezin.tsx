import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTitel } from '../components/Pagina';
import { codeTekst } from '../lib/tekst';
import { useGezin } from '../lib/gezin';
import { MAX_LEDEN, volgendeLetter } from '../lib/gezinnen';

/** Kiezen wie je bent en vastleggen wie er bij het gezin horen. Als poort komt dit scherm voor al het andere. */
export function Gezin({ poort }: { poort?: boolean }) {
  useTitel('Wie ben jij?');
  const navigate = useNavigate();
  const terug: unknown = useLocation().state?.terug;
  const { gezin, ik, kiesIk, leden: huidig, bewaar } = useGezin();
  const [lid, setLid] = useState(ik ?? (huidig.length === 1 ? huidig[0].id : null));
  const [naam, setNaam] = useState(gezin.naam);
  const [samenstelling, setSamenstelling] = useState(gezin.samenstelling);
  const [leden, setLeden] = useState(huidig);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState(false);
  const letter = volgendeLetter([...gezin.leden, ...leden].map((l) => l.id));

  const opslaan = async (e: FormEvent) => {
    e.preventDefault();
    if (!lid || bezig) return;
    setBezig(true);
    setFout(false);
    const anders = naam.trim() !== gezin.naam || samenstelling.trim() !== gezin.samenstelling ||
      JSON.stringify(leden.map((l) => [l.id, l.naam.trim()])) !== JSON.stringify(huidig.map((l) => [l.id, l.naam]));
    try {
      if (anders) await bewaar({ soort: 'gezin', naam, samenstelling, leden: leden.map(({ id, naam: n }) => ({ id, naam: n })) });
    } catch (f) {
      console.error(f);
      setFout(true);
      setBezig(false);
      return;
    }
    kiesIk(lid);
    setBezig(false);
    if (!poort) navigate(typeof terug === 'string' ? terug : '/');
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
          {leden.map((l, i) => (
            <div key={l.id} className="gebied">
              <input
                type="radio"
                name="lid"
                required
                checked={lid === l.id}
                aria-label={`Ik ben ${l.naam || `deelnemer ${i + 1}`}`}
                onChange={() => setLid(l.id)}
              />
              <input
                className="veld"
                type="text"
                maxLength={30}
                placeholder={i ? `Naam van deelnemer ${i + 1}` : 'Naam van de beheerder'}
                aria-label={i ? `Naam van deelnemer ${i + 1}` : 'Naam van de beheerder'}
                value={l.naam}
                onChange={(e) => setLeden(leden.map((x) => (x.id === l.id ? { ...x, naam: e.target.value } : x)))}
              />
              {i > 0 && (
                <button
                  type="button"
                  className="vierkant vierkant--44"
                  aria-label={`${l.naam || `Deelnemer ${i + 1}`} weghalen`}
                  onClick={() => {
                    if (l.naam && !window.confirm(`${l.naam} weghalen? De stemmen van ${l.naam} tellen dan niet meer mee.`)) return;
                    setLeden(leden.filter((x) => x.id !== l.id));
                    if (lid === l.id) setLid(null);
                  }}
                >
                  ×
                </button>
              )}
            </div>
          ))}
          <small>De bovenste is de beheerder en kan vakanties en plaatsen verwijderen.</small>
          {leden.length < MAX_LEDEN && letter && (
            <div><button type="button" className="knop" onClick={() => setLeden([...leden, { id: letter, naam: '' }])}>Deelnemer toevoegen</button></div>
          )}
        </fieldset>
        <label className="stapel-8">
          <span>Naam van het gezin</span>
          <input className="veld" type="text" maxLength={40} required value={naam} onChange={(e) => setNaam(e.target.value)} />
        </label>
        <label className="stapel-8">
          <span>Wie gaan er mee?</span>
          <small>Hier houdt Vakantiekiezer rekening mee bij het uitzoeken.</small>
          <input
            className="veld"
            type="text"
            maxLength={200}
            placeholder="Bijvoorbeeld: twee volwassenen, kinderen van 6 en 9"
            value={samenstelling}
            onChange={(e) => setSamenstelling(e.target.value)}
          />
        </label>
        {gezin.code && !poort && (
          <div className="tip tip--4">
            <strong>Gezinscode: <span className="code">{codeTekst(gezin.code)}</span></strong>
            <span>Nodig om op een ander apparaat mee te doen. Geef de code alleen aan je eigen gezin.</span>
          </div>
        )}
        {fout && <p role="alert">Opslaan lukt nu niet. Probeer het zo nog eens.</p>}
        <div className="knoppen">
          <button type="submit" className="knop knop--accent knop--groei" disabled={bezig}>{bezig ? 'Bewaren…' : 'Opslaan'}</button>
        </div>
      </form>
    </main>
  );
}
