import { useId, useRef } from 'react';
import type { Activiteit, Kostenpost, Onderzoek } from '../data/types';
import { usePlanner } from '../lib/planner';
import { euro } from '../lib/tekst';

export const prijsTekst = (prijs: number) => (prijs ? `${euro(prijs)} p.p.` : 'Gratis');

/** Telt een activiteit mee in de kosten, of niet meer. Ontbreekt als de prijs niet is uitgezocht. */
export function KiesActiviteit({ id, activiteit: a }: { id: string; activiteit: Activiteit }) {
  const { kiesActiviteit } = usePlanner();
  if (a.prijs === undefined) return null;
  return (
    <button
      type="button"
      className="stemknop kiesknop"
      aria-pressed={!!a.gekozen}
      aria-label={`${a.naam} ${a.gekozen ? 'niet meer meetellen' : 'meetellen'}`}
      onClick={() => kiesActiviteit(id, a.naam, !a.gekozen)}
    >
      {a.gekozen ? 'Gekozen' : 'Kies'}
    </button>
  );
}

export function ActiviteitenUitleg({ onderzoek: o }: { onderzoek: Onderzoek }) {
  return (
    <small>
      {o.activiteiten.some((a) => a.prijs !== undefined)
        ? 'Kies wat jullie willen doen. De kosten tellen mee in het totaal, voor het hele gezin.'
        : 'De kosten van deze activiteiten zijn nog niet uitgezocht. Kies “Verander type reis” om opnieuw te laten zoeken.'}
    </small>
  );
}

/** De kostenpost Activiteiten; opent de lijst om te kiezen wat meetelt. */
export function ActiviteitenPost({ id, post: k, activiteiten }: { id: string; post: Kostenpost; activiteiten: Activiteit[] }) {
  const { kiesActiviteit } = usePlanner();
  const venster = useRef<HTMLDialogElement>(null);
  const kop = useId();
  const gekozen = activiteiten.filter((a) => a.gekozen).length;
  return (
    <>
      <button type="button" className="regelknop" aria-haspopup="dialog" onClick={() => venster.current?.showModal()}>
        {k.naam}
        <small>{gekozen ? `${gekozen} gekozen` : 'Nog niets gekozen'}</small>
      </button>
      <dialog ref={venster} className="venster" aria-labelledby={kop}>
        <div className="paneel">
          <h2 id={kop}>{k.naam}</h2>
          <fieldset>
            <legend>Kies wat jullie willen doen. Het totaal verandert mee, voor het hele gezin.</legend>
            {activiteiten.map((a) => a.prijs !== undefined && (
              <label key={a.naam} className="gebied">
                <input type="checkbox" checked={!!a.gekozen} onChange={() => kiesActiviteit(id, a.naam, !a.gekozen)} />
                <span>
                  <strong>{a.naam}: {prijsTekst(a.prijs)}</strong>
                  <small>{a.tekst}</small>
                </span>
              </label>
            ))}
          </fieldset>
          <p aria-live="polite"><strong>Samen {euro(k.bedrag * k.aantal)} voor {k.aantal} {k.eenheid}</strong></p>
          <small>De prijzen zijn schattingen. Open een activiteit op de pagina voor meer uitleg.</small>
          <button type="button" className="knop" onClick={() => venster.current?.close()}>Sluiten</button>
        </div>
      </dialog>
    </>
  );
}
