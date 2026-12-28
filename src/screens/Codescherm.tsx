import { useEffect, useState, type FormEvent } from 'react';
import { bewaardeCode, meldAanBijGezin } from '../lib/api';
import { leesCode } from '../lib/gezinnen';

const FOUTEN = {
  verlopen: 'De code van je gezin is veranderd. Vraag de nieuwe code aan de beheerder.',
  fout: 'Deze code werkt niet. Vraag de code aan de beheerder.',
  dicht: 'Er is te vaak een verkeerde code ingevuld. Probeer het over een uur nog eens.',
  storing: 'Aanmelden lukt nu niet. Probeer het zo nog eens.',
};

/** Eén keer per apparaat de code van het gezin invullen. */
export function Codescherm({ ververs }: { ververs: () => Promise<void> }) {
  // Was er al een code, dan klopt die niet meer.
  const [fout, setFout] = useState<keyof typeof FOUTEN | null>(bewaardeCode() ? 'verlopen' : null);
  const [code, setCode] = useState('');
  const [bezig, setBezig] = useState(false);
  useEffect(() => {
    document.title = 'Gezinscode – Vakantiekiezer';
  }, []);

  const verder = async (e: FormEvent) => {
    e.preventDefault();
    if (!leesCode(code) || bezig) return;
    setBezig(true);
    const uit = await meldAanBijGezin(code).catch(() => 'storing' as const);
    // Klopt de code, dan is dit scherm na het verversen weg.
    if (uit === 'gelukt') await ververs();
    setBezig(false);
    setFout(uit === 'gelukt' ? 'storing' : uit);
  };

  return (
    <main>
      <form className="instellingen" onSubmit={verder}>
        <div className="stapel-4">
          <h1>Vakantiekiezer</h1>
          <span className="grijs">Vul de code van je gezin in. Dat hoeft één keer op dit apparaat.</span>
        </div>
        <label className="stapel-8">
          <span>Gezinscode</span>
          <input
            className="veld veld--code"
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={20}
            placeholder="Bijvoorbeeld KRT47"
            required
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setFout(null);
            }}
          />
        </label>
        <p role="alert" className={fout ? undefined : 'verborgen'}>
          {fout && FOUTEN[fout]}
        </p>
        <div className="knoppen">
          <button type="submit" className="knop knop--accent knop--groei" disabled={bezig}>{bezig ? 'Controleren…' : 'Verder'}</button>
        </div>
      </form>
    </main>
  );
}
