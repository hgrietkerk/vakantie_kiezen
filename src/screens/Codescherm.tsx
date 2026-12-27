import { useEffect, useState, type FormEvent } from 'react';
import { bewaarCode, bewaardeCode } from '../lib/api';
import { leesCode } from '../lib/gezinnen';

/** Eén keer per apparaat de code van het gezin invullen. */
export function Codescherm({ ververs }: { ververs: () => Promise<void> }) {
  // Was er al een code, dan klopt die niet meer.
  const [fout, setFout] = useState(bewaardeCode() !== '');
  const [code, setCode] = useState('');
  const [bezig, setBezig] = useState(false);
  useEffect(() => {
    document.title = 'Gezinscode – Vakantiekiezer';
  }, []);

  const verder = async (e: FormEvent) => {
    e.preventDefault();
    if (!leesCode(code) || bezig) return;
    setBezig(true);
    bewaarCode(code);
    await ververs();
    // Klopt de code, dan is dit scherm nu weg.
    setBezig(false);
    setFout(true);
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
            required
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setFout(false);
            }}
          />
        </label>
        <p role="alert" className={fout ? undefined : 'verborgen'}>
          {fout && 'Deze code werkt niet. Vraag de code aan de beheerder.'}
        </p>
        <div className="knoppen">
          <button type="submit" className="knop knop--accent knop--groei" disabled={bezig}>{bezig ? 'Controleren…' : 'Verder'}</button>
        </div>
      </form>
    </main>
  );
}
