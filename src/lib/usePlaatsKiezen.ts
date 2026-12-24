import { useCallback, useRef, useState } from 'react';
import { plekOp, type Plek } from './plaatsen';

export type Keuzestap =
  | { stap: 'rust' }
  | { stap: 'zoekt' }
  | { stap: 'gekozen'; plek: Plek; heelLand: boolean }
  | { stap: 'melding'; tekst: string };

export const ZOEKFOUT = 'Opzoeken lukt nu niet. Probeer het zo nog eens.';

/** Een plaats kiezen door op de kaart te klikken of via het zoekveld. */
export function usePlaatsKiezen() {
  const [stand, setStand] = useState<Keuzestap>({ stap: 'rust' });
  const [volg, setVolg] = useState(false);
  const laatste = useRef(0);

  const klik = useCallback(async (lat: number, lon: number, niveau: number, ruim: boolean) => {
    const dit = ++laatste.current;
    setVolg(false);
    setStand({ stap: 'zoekt' });
    let nieuw: Keuzestap;
    try {
      const plek = await plekOp(lat, lon, niveau);
      nieuw = plek ? { stap: 'gekozen', plek, heelLand: ruim } : { stap: 'melding', tekst: 'Hier is geen plaats gevonden. Klik op het land of op een plaatsnaam.' };
    } catch (e) {
      console.error(e);
      nieuw = { stap: 'melding', tekst: ZOEKFOUT };
    }
    // Er is intussen ergens anders geklikt.
    if (dit === laatste.current) setStand(nieuw);
  }, []);

  const kies = useCallback((plek: Plek) => {
    laatste.current++;
    setVolg(true);
    setStand({ stap: 'gekozen', plek, heelLand: false });
  }, []);

  const sluit = useCallback(() => {
    laatste.current++;
    setStand({ stap: 'rust' });
  }, []);

  return { stand, plek: stand.stap === 'gekozen' ? stand.plek : null, volg, klik, kies, sluit };
}
