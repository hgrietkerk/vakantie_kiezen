import { useState, type FormEvent } from 'react';
import { gebiedTekst, type Gebied } from '../lib/gebied';
import { zoekPlekken, type Plek } from '../lib/plaatsen';
import { ZOEKFOUT } from '../lib/usePlaatsKiezen';

interface Props {
  kies: (plek: Plek) => void;
  begin: () => void;
  label?: string;
  /** Zoekt alleen hierbinnen. */
  gebied?: Gebied;
}

export function Zoeken({ kies, begin, label = 'Klik op de kaart of zoek een plaats', gebied = 'wereld' }: Props) {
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
      setPlekken(await zoekPlekken(vraag.trim(), gebied));
    } catch (f) {
      console.error(f);
      setFout(true);
    }
    setBezig(false);
  };

  const tekst = bezig ? 'Zoeken…' : fout ? ZOEKFOUT : plekken?.length === 0 ? (gebied === 'wereld' ? 'Niets gevonden. Controleer de spelling.' : `Niets gevonden in ${gebiedTekst(gebied)}. Controleer de spelling, of wijzig het gebied van de vakantie.`) : '';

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
