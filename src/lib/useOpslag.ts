import { useCallback, useEffect, useRef, useState } from 'react';
import { pasToe, type Opslag, type Wijziging } from './opslag';

const API = '/api/planner';
const VERVERS_MS = 20_000;

async function haalOp(): Promise<Opslag> {
  const antwoord = await fetch(API);
  if (!antwoord.ok) throw new Error(`Ophalen mislukt (${antwoord.status})`);
  return antwoord.json();
}

/**
 * De gedeelde gegevens. Wijzigingen zijn direct zichtbaar en worden op volgorde
 * bewaard; wijzigingen van anderen komen binnen bij het verversen.
 */
export function useOpslag() {
  const [opslag, setOpslag] = useState<Opslag | null>(null);
  const [fout, setFout] = useState<'laden' | 'bewaren' | null>(null);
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

  useEffect(() => {
    const alsZichtbaar = () => {
      if (document.visibilityState === 'visible') void ververs();
    };
    void ververs();
    const klok = setInterval(alsZichtbaar, VERVERS_MS);
    document.addEventListener('visibilitychange', alsZichtbaar);
    return () => {
      clearInterval(klok);
      document.removeEventListener('visibilitychange', alsZichtbaar);
    };
  }, [ververs]);

  const wijzig = useCallback(
    (w: Wijziging) => {
      versie.current++;
      wachtend.current++;
      setOpslag((o) => o && pasToe(o, w));
      rij.current = rij.current.then(async () => {
        let gelukt = false;
        try {
          const antwoord = await fetch(API, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(w),
          });
          if (!antwoord.ok) throw new Error(`Bewaren mislukt (${antwoord.status})`);
          gelukt = true;
        } catch (e) {
          console.error(e);
        }
        wachtend.current--;
        setFout(gelukt ? null : 'bewaren');
        // Toon weer wat er echt is vastgelegd.
        if (!gelukt) await ververs();
      });
    },
    [ververs],
  );

  return { opslag, fout, wijzig, ververs };
}
