import { useState, type FormEvent } from 'react';
import { zoekPlekken, type Plek } from '../lib/plaatsen';
import { ZOEKFOUT } from '../lib/usePlaatsKiezen';

export function Zoeken({ kies, begin, label = 'Klik op de kaart of zoek een plaats' }: { kies: (plek: Plek) => void; begin: () => void; label?: string }) {
  const [vraag, setVraag] = useState('');
  const [bezig, setBezig] = useState(false);
  const [plekken, setPlekken] = useState<Plek[] | null>(null);
  const [fout, setFout] = useState(false);

  const zoek = async (e: FormEvent) => {
    e.preventDefault();
    if (!vraag.trim() || bezig) return;
    begin();
    setBezig(true);
    setFout(false);
    setPlekken(null);
    try {
      setPlekken(await zoekPlekken(vraag.trim()));
    } catch (f) {
      console.error(f);
      setFout(true);
    }
    setBezig(false);
  };

  const tekst = bezig ? 'Zoeken…' : fout ? ZOEKFOUT : plekken?.length === 0 ? 'Niets gevonden. Controleer de spelling.' : '';

  return (
    <form className="zoek" role="search" onSubmit={zoek}>
      <label htmlFor="zoek">{label}</label>
      <div className="zoek__regel">
        <input
          id="zoek"
          className="veld"
          type="text"
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Land, streek of stad"
          value={vraag}
          onChange={(e) => {
            setVraag(e.target.value);
            setPlekken(null);
            setFout(false);
          }}
        />
        <button type="submit" className="knop">Zoek</button>
      </div>
      <p role="status" className={tekst ? 'zoek__melding' : 'verborgen'}>{tekst}</p>
      {!!plekken?.length && (
        <ul className="zoek__lijst">
          {plekken.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  setPlekken(null);
                  setVraag('');
                  kies(p);
                }}
              >
                <strong>{p.naam}</strong>
                <small>{[p.streek, p.land].filter(Boolean).join(', ') || 'Land'}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
