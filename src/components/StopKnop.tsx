import { useEffect, useId, useRef, useState } from 'react';
import type { Route } from '../data/types';
import { usePlanner } from '../lib/planner';
import type { GeplandeStop } from '../lib/route';
import { Foto } from './Foto';

interface VensterProps {
  route: Route;
  /** Dezelfde plek; meer dan een als de route er terugkomt. */
  stops: GeplandeStop[];
  sluit: () => void;
}

/** Een venster met foto, waarom jullie langs een stop komen en wat er te doen is. */
export function StopVenster({ route, stops, sluit }: VensterProps) {
  const { plaatsen } = usePlanner();
  const venster = useRef<HTMLDialogElement>(null);
  const kop = useId();
  useEffect(() => {
    if (!venster.current?.open) venster.current?.showModal();
  }, []);

  const { naam } = stops[0];
  const plaats = plaatsen.find((p) => p.id === route.id);
  const alles = plaats && 'totaal' in plaats ? plaats.onderzoek.stopuitleg : undefined;
  const uitleg = alles?.[naam];

  return (
    <dialog ref={venster} className="venster venster--breed" aria-labelledby={kop} onClose={sluit}>
      <div className="paneel">
        <div className="stapel-2">
          <small>{stops.map((s) => s.dagen).join(' en ').replaceAll('en Dag', 'en dag')}</small>
          <h2 id={kop}>{naam}</h2>
        </div>
        <Foto naam={naam} onderwerpen={uitleg?.foto ? [uitleg.foto, naam] : [naam]} />
        {uitleg ? (
          <>
            <div className="stapel-4"><h3>Waarom hierlangs</h3><p>{uitleg.waarom}</p></div>
            <div className="stapel-4"><h3>Wat maakt het uniek</h3><p>{uitleg.uniek}</p></div>
            <div className="stapel-4"><h3>Wat gaan we doen</h3><p>{uitleg.doen}</p></div>
          </>
        ) : (
          <>
            {[...new Set(stops.map((s) => s.wat))].map((wat) => <p key={wat}>{wat}</p>)}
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
  );
}

/** De naam van een stop; opent het venster erover. */
export function StopKnop({ route, stop, als: Kop }: { route: Route; stop: GeplandeStop; als: 'h2' | 'strong' }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Kop><button type="button" className="regelknop" aria-haspopup="dialog" onClick={() => setOpen(true)}>{stop.naam}</button></Kop>
      {/* De foto wordt pas opgehaald als het venster opengaat. */}
      {open && <StopVenster route={route} stops={[stop]} sluit={() => setOpen(false)} />}
    </>
  );
}
