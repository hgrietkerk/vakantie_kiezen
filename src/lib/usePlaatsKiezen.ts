import { useCallback, useRef, useState } from 'react';
import { gebiedTekst, inGebied, type Gebied } from './gebied';
import { plekOp, type Label, type Plek } from './plaatsen';

export type Keuzestap =
  | { stap: 'rust' }
  | { stap: 'zoekt' }
  | { stap: 'gekozen'; plek: Plek }
  | { stap: 'melding'; tekst: string };

export const ZOEKFOUT = 'Opzoeken lukt nu niet. Probeer het zo nog eens.';

/** Een plaats kiezen door op de kaart te klikken of via het zoekveld. */
export function usePlaatsKiezen(gebied: Gebied) {
  const [stand, setStand] = useState<Keuzestap>({ stap: 'rust' });
  const [volg, setVolg] = useState(false);
  const laatste = useRef(0);

  const klik = useCallback(async (lat: number, lon: number, niveau: number, label?: Label) => {
    const dit = ++laatste.current;
    setVolg(false);
    setStand({ stap: 'zoekt' });
    let nieuw: Keuzestap;
    try {
      const plek = await plekOp(lat, lon, niveau, label);
      nieuw = plek && !inGebied(gebied, plek)
        ? { stap: 'melding', tekst: `${plek.naam} ligt buiten het gebied van deze vakantie: ${gebiedTekst(gebied)}.` }
        : plek ? { stap: 'gekozen', plek } : { stap: 'melding', tekst: 'Hier is geen plaats gevonden. Klik op het land of op een plaatsnaam.' };
    } catch (e) {
      console.error(e);
      nieuw = { stap: 'melding', tekst: ZOEKFOUT };
    }
    // Er is intussen ergens anders geklikt.
    if (dit === laatste.current) setStand(nieuw);
  }, [gebied]);

  const kies = useCallback((plek: Plek) => {
    laatste.current++;
    setVolg(true);
    setStand({ stap: 'gekozen', plek });
  }, []);

  const sluit = useCallback(() => {
    laatste.current++;
    setStand({ stap: 'rust' });
  }, []);

  return { stand, plek: stand.stap === 'gekozen' ? stand.plek : null, volg, klik, kies, sluit };
}
