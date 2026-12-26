import { useCallback, useEffect, useRef, useState } from 'react';
import { isBezig } from './uitslag';
import { pasToe, type Opslag, type Wijziging } from './opslag';

const API = '/api/planner';
const VERVERS_MS = 20_000;
/** Als Claude iets uitzoekt, willen we de uitslag snel zien. */
const VERVERS_BEZIG_MS = 5_000;

export type Fout = 'laden' | 'bewaren' | 'limietDag' | 'limietMaand';

async function haalOp(): Promise<Opslag> {
  const antwoord = await fetch(API);
  if (!antwoord.ok) throw new Error(`Ophalen mislukt (${antwoord.status})`);
  return antwoord.json();
}

const stuur = (adres: string, inhoud: unknown) =>
  fetch(adres, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(inhoud),
  });

/**
 * De gedeelde gegevens. Wijzigingen zijn direct zichtbaar en worden op volgorde
 * bewaard; wijzigingen van anderen komen binnen bij het verversen.
 */
export function useOpslag() {
  const [opslag, setOpslag] = useState<Opslag | null>(null);
  const [fout, setFout] = useState<Fout | null>(null);
  const rij = useRef<Promise<unknown>>(Promise.resolve());
  const wachtend = useRef(0);
  const versie = useRef(0);

  const ververs = useCallback(async () => {
    if (wachtend.current) return;
    const bij = versie.current;
    try {
      const nieuw = await haalOp();
      // Tijdens het ophalen is er iets gewijzigd: dit antwoord is verouderd.
      if (bij !== versie.current) return;
      setOpslag(nieuw);
      setFout((f) => (f === 'laden' ? null : f));
    } catch (e) {
      console.error(e);
      setFout((f) => f ?? 'laden');
    }
  }, []);

  const bezig = !!opslag && Object.values(opslag.uitzoeken).some((s) => isBezig(s));

  useEffect(() => {
    void ververs();
  }, [ververs]);

  useEffect(() => {
    const alsZichtbaar = () => {
      if (document.visibilityState === 'visible') void ververs();
    };
    const klok = setInterval(alsZichtbaar, bezig ? VERVERS_BEZIG_MS : VERVERS_MS);
    document.addEventListener('visibilitychange', alsZichtbaar);
    return () => {
      clearInterval(klok);
      document.removeEventListener('visibilitychange', alsZichtbaar);
    };
  }, [ververs, bezig]);

  const wijzig = useCallback(
    (w: Wijziging) => {
      versie.current++;
      wachtend.current++;
      setOpslag((o) => o && pasToe(o, w));
      rij.current = rij.current.then(async () => {
        let mislukt: Fout | null = 'bewaren';
        try {
          const antwoord = await stuur(API, w);
          if (antwoord.status === 429) mislukt = (await antwoord.json()).limiet === 'maand' ? 'limietMaand' : 'limietDag';
          if (!antwoord.ok) throw new Error(`Bewaren mislukt (${antwoord.status})`);
          if (w.soort === 'uitzoeken') {
            const start = await stuur('/api/uitzoeken', { id: w.id });
            if (!start.ok) throw new Error(`Uitzoeken starten mislukt (${start.status})`);
          }
          mislukt = null;
        } catch (e) {
          console.error(e);
        }
        wachtend.current--;
        setFout(mislukt);
        // Toon weer wat er echt is vastgelegd.
        if (mislukt) await ververs();
      });
    },
    [ververs],
  );

  return { opslag, fout, wijzig, ververs };
}
