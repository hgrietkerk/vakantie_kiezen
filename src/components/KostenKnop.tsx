import { useId, useRef } from 'react';
import type { Kostenpost } from '../data/types';
import { usePlanner } from '../lib/planner';
import { euro } from '../lib/tekst';
import { NIVEAUS } from '../lib/uitslag';

export const NAAM = { eenvoudig: 'Eenvoudig', gemiddeld: 'Gemiddeld', luxe: 'Luxe' };

/** De naam van een kostenpost; opent de aannames en bronnen, en de keuze tussen eenvoudig en luxe. */
export function KostenKnop({ id, post: k }: { id: string; post: Kostenpost }) {
  const { kiesNiveau, vergelijk } = usePlanner();
  const venster = useRef<HTMLDialogElement>(null);
  const kop = useId();
  // Uitgezocht voordat Claude de aannames meegaf.
  if (!k.details) return k.naam;
  const { niveaus, bronnen } = k.details;
  const opties = NIVEAUS.filter((n) => niveaus[n]);

  return (
    <>
      <button type="button" className="regelknop" aria-haspopup="dialog" onClick={() => venster.current?.showModal()}>
        {k.naam}
        {opties.length > 1 && k.niveau !== 'gemiddeld' && <small>{NAAM[k.niveau]}</small>}
      </button>
      <dialog ref={venster} className="venster" aria-labelledby={kop}>
        <div className="paneel">
          <h2 id={kop}>{k.naam}</h2>
          {opties.length > 1 ? (
            <fieldset>
              <legend>
                {vergelijk
                  ? `Bij Overzicht reisdoelen staan nu alle plaatsen op ${NAAM[vergelijk]}. Zet daar “Per plaats” aan om hier te kiezen.`
                  : 'Kies wat bij jullie past. Het totaal verandert mee, voor het hele gezin.'}
              </legend>
              {opties.map((n) => (
                <label key={n} className="gebied">
                  <input type="radio" name={kop} checked={k.niveau === n} disabled={!!vergelijk} onChange={() => k.post !== 'activiteiten' && kiesNiveau(id, k.post, n)} />
                  <span>
                    <strong>{NAAM[n]}: {euro(niveaus[n]!.bedrag)} {k.per}</strong>
                    <small>{niveaus[n]!.aanname}</small>
                    <small>Samen {euro(niveaus[n]!.bedrag * k.aantal)} voor {k.aantal} {k.eenheid}</small>
                  </span>
                </label>
              ))}
            </fieldset>
          ) : (
            <p>{niveaus.gemiddeld.aanname}</p>
          )}
          <div className="stapel-4">
            <h3>Bronnen</h3>
            {bronnen.length ? (
              <ul className="bronnen">
                {bronnen.map((b) => (
                  <li key={b.url}><a href={b.url} target="_blank" rel="noreferrer">{b.titel}</a></li>
                ))}
              </ul>
            ) : (
              <p>Hier is geen bron voor gevonden. Dit is een schatting.</p>
            )}
          </div>
          <button type="button" className="knop" onClick={() => venster.current?.close()}>Sluiten</button>
        </div>
      </dialog>
    </>
  );
}
