import { useEffect, useId, useRef, useState } from 'react';
import type { Activiteit } from '../data/types';
import { KiesActiviteit, prijsTekst } from './ActiviteitKeuze';
import { Foto } from './Foto';

/** De naam van een activiteit; opent een venster met foto en uitleg. */
export function ActiviteitKnop({ id, activiteit: a }: { id: string; activiteit: Activiteit }) {
  const [open, setOpen] = useState(false);
  const venster = useRef<HTMLDialogElement>(null);
  const kop = useId();
  useEffect(() => {
    if (open && !venster.current?.open) venster.current?.showModal();
  }, [open]);

  return (
    <>
      <button type="button" className="regelknop" aria-haspopup="dialog" onClick={() => setOpen(true)}>{a.naam}</button>
      {/* De foto wordt pas opgehaald als het venster opengaat. */}
      {open && (
        <dialog ref={venster} className="venster venster--breed" aria-labelledby={kop} onClose={() => setOpen(false)}>
          <div className="paneel">
            <div className="stapel-2">
              <small>{a.type}</small>
              <h2 id={kop}>{a.naam}</h2>
            </div>
            <Foto naam={a.naam} onderwerpen={a.foto ? [a.foto] : []} />
            <p>{a.toelichting ?? a.tekst}</p>
            {!a.toelichting && <small>Laat de plaats opnieuw uitzoeken voor meer uitleg en een foto.</small>}
            {a.prijs !== undefined && (
              <div className="tussen tussen--vast">
                <strong>{prijsTekst(a.prijs)}</strong>
                <KiesActiviteit id={id} activiteit={a} />
              </div>
            )}
            <button type="button" className="knop" onClick={() => venster.current?.close()}>Sluiten</button>
          </div>
        </dialog>
      )}
    </>
  );
}
