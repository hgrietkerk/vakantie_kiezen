import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import type { Plaats } from '../data/types';
import { hernoemd } from '../lib/plaatsen';
import { usePlanner } from '../lib/planner';

/** Potlood met een venster om de naam van een plaats te wijzigen. */
export function NaamWijzigen({ plaats: p }: { plaats: Plaats }) {
  const { wijzigPlaats } = usePlanner();
  const [open, setOpen] = useState(false);
  const [naam, setNaam] = useState('');
  const [bezig, setBezig] = useState(false);
  const venster = useRef<HTMLDialogElement>(null);
  const kop = useId();
  useEffect(() => {
    if (open && !venster.current?.open) venster.current?.showModal();
  }, [open]);

  const bewaar = async (e: FormEvent) => {
    e.preventDefault();
    if (!naam.trim() || bezig) return;
    setBezig(true);
    wijzigPlaats(p.id, await hernoemd(p, naam));
    setBezig(false);
    venster.current?.close();
  };

  return (
    <>
      <button
        type="button"
        className="beheer__potlood"
        title="Naam wijzigen"
        aria-label={`Naam van ${p.naam} wijzigen`}
        aria-haspopup="dialog"
        onClick={() => {
          setNaam(p.naam);
          setOpen(true);
        }}
      >
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
          <path d="M2 14l1-4 8-8 3 3-8 8-4 1zM9 4l3 3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <dialog ref={venster} className="venster" aria-labelledby={kop} onClose={() => setOpen(false)}>
          <form className="paneel" onSubmit={bewaar}>
            <h2 id={kop}>Naam van {p.naam} wijzigen</h2>
            <label className="stapel-4">
              <span>Nieuwe naam</span>
              <input className="veld" type="text" autoComplete="off" maxLength={100} required value={naam} onChange={(e) => setNaam(e.target.value)} />
            </label>
            {p.land && (
              <div className="stapel-8">
                <small>Gaat de reis door het hele land? Dan staat de plaats voortaan als land op de kaart.</small>
                <div>
                  <button type="button" className="tekstknop" onClick={() => setNaam(p.land)}>Neem {p.land} als naam</button>
                </div>
              </div>
            )}
            <small>Stemmen, kosten en route blijven bewaard.</small>
            <div className="knoppen">
              <button type="submit" className="knop knop--accent" disabled={bezig || !naam.trim()}>{bezig ? 'Bewaren…' : 'Opslaan'}</button>
              <button type="button" className="knop" onClick={() => venster.current?.close()}>Annuleren</button>
            </div>
          </form>
        </dialog>
      )}
    </>
  );
}
