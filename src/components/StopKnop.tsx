import { useEffect, useId, useRef, useState } from 'react';
import type { Route } from '../data/types';
import { usePlanner } from '../lib/planner';
import type { GeplandeStop } from '../lib/route';
import { Foto } from './Foto';

/** De naam van een stop; opent een venster met foto, waarom jullie er komen en wat er te doen is. */
export function StopKnop({ route, stop: s, als: Kop }: { route: Route; stop: GeplandeStop; als: 'h2' | 'strong' }) {
  const { plaatsen } = usePlanner();
  const [open, setOpen] = useState(false);
  const venster = useRef<HTMLDialogElement>(null);
  const kop = useId();
  useEffect(() => {
    if (open && !venster.current?.open) venster.current?.showModal();
  }, [open]);

  const plaats = plaatsen.find((p) => p.id === route.id);
  const alles = plaats && 'totaal' in plaats ? plaats.onderzoek.stopuitleg : undefined;
  const uitleg = alles?.[s.naam];

  return (
    <>
      <Kop><button type="button" className="regelknop" aria-haspopup="dialog" onClick={() => setOpen(true)}>{s.naam}</button></Kop>
      {/* De foto wordt pas opgehaald als het venster opengaat. */}
      {open && (
        <dialog ref={venster} className="venster venster--breed" aria-labelledby={kop} onClose={() => setOpen(false)}>
          <div className="paneel">
            <div className="stapel-2">
              <small>{s.dagen}</small>
              <h2 id={kop}>{s.naam}</h2>
            </div>
            <Foto naam={s.naam} onderwerpen={uitleg?.foto ? [uitleg.foto, s.naam] : [s.naam]} />
            {uitleg ? (
              <>
                <div className="stapel-4"><h3>Waarom hierlangs</h3><p>{uitleg.waarom}</p></div>
                <div className="stapel-4"><h3>Wat maakt het uniek</h3><p>{uitleg.uniek}</p></div>
                <div className="stapel-4"><h3>Wat gaan we doen</h3><p>{uitleg.doen}</p></div>
              </>
            ) : (
              <>
                <p>{s.wat}</p>
                <small>
                  {alles
                    ? 'Deze stop zat niet in het voorstel, dus er is geen uitleg over uitgezocht.'
                    : `Laat ${route.naam} opnieuw uitzoeken voor meer uitleg over de stops.`}
                </small>
              </>
            )}
            <button type="button" className="knop" onClick={() => venster.current?.close()}>Sluiten</button>
          </div>
        </dialog>
      )}
    </>
  );
}
