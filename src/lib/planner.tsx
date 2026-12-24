import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Gezinslid, Locatie, Reis, Route, Stop } from '../data/types';
import { LOCATIES, NIEUW_ID, REIS, ROUTES } from '../data/voorbeeld';
import { GEZIN, type Gebied } from './opslag';
import { useOpslag } from './useOpslag';

interface Planner {
  /** Het gezinslid dat dit apparaat gebruikt; null zolang dat niet gekozen is. */
  ik: Gezinslid | null;
  kiesIk: (lid: Gezinslid) => void;
  naam: (lid: Gezinslid) => string;
  zetNaam: (lid: Gezinslid, naam: string) => void;
  reis: Reis;
  zetReis: (reis: Reis) => void;
  stemmen: Record<string, Gezinslid[]>;
  wisselStem: (id: string) => void;
  /** Of Claude bezig is de nieuwe plaats uit te zoeken. */
  bezig: boolean;
  startUitzoeken: (gebied: Gebied) => void;
  routes: Route[];
  zetStops: (id: string, stops: Stop[]) => void;
  /** Wie de locatie heeft toegevoegd. */
  toegevoegdDoor: (locatie: Locatie) => string;
}

const PlannerContext = createContext<Planner | null>(null);

const IK_SLEUTEL = 'waarheen-ik';

function leesIk(): Gezinslid | null {
  try {
    return GEZIN.find((lid) => lid === localStorage.getItem(IK_SLEUTEL)) ?? null;
  } catch {
    return null;
  }
}

export function PlannerProvider({ children }: { children: ReactNode }) {
  const { opslag, fout, wijzig, ververs } = useOpslag();
  const [ik, setIk] = useState(leesIk);

  const planner = useMemo<Planner | null>(() => {
    if (!opslag) return null;
    const naam = (lid: Gezinslid) => opslag.namen[lid] || lid;
    const stemmen = Object.fromEntries(LOCATIES.map((l) => [l.id, opslag.stemmen[l.id] ?? []]));
    return {
      ik,
      kiesIk: (lid) => {
        setIk(lid);
        try {
          localStorage.setItem(IK_SLEUTEL, lid);
        } catch {
          // Zonder opslag in de browser geldt de keuze tot het herladen.
        }
      },
      naam,
      zetNaam: (lid, nieuw) => wijzig({ soort: 'naam', lid, naam: nieuw }),
      reis: opslag.reis ?? REIS,
      zetReis: (reis) => wijzig({ soort: 'reis', reis }),
      stemmen,
      wisselStem: (locatie) =>
        ik && wijzig({ soort: 'stem', locatie, lid: ik, voor: !stemmen[locatie].includes(ik) }),
      bezig: !!opslag.plaats,
      startUitzoeken: (gebied) => ik && wijzig({ soort: 'plaats', gebied, door: ik }),
      routes: ROUTES.map((r) => ({ ...r, ...opslag.routes[r.id] })),
      zetStops: (route, stops) => ik && wijzig({ soort: 'route', route, stops, door: ik }),
      toegevoegdDoor: (l) => naam((l.id === NIEUW_ID && opslag.plaats?.door) || l.door),
    };
  }, [opslag, ik, wijzig]);

  if (!planner) {
    return (
      <main className="laden" aria-live="polite">
        {fout ? (
          <>
            <p>De gegevens konden niet worden geladen.</p>
            <button type="button" className="knop" onClick={ververs}>Opnieuw proberen</button>
          </>
        ) : (
          <p>Laden…</p>
        )}
      </main>
    );
  }
  return (
    <PlannerContext value={planner}>
      {children}
      {fout && (
        <p className="melding" role="alert">
          {fout === 'bewaren'
            ? 'Je laatste wijziging is niet bewaard. Probeer het opnieuw.'
            : 'Geen verbinding. Je ziet mogelijk niet de laatste keuzes.'}
        </p>
      )}
    </PlannerContext>
  );
}

export function usePlanner() {
  const planner = useContext(PlannerContext);
  if (!planner) throw new Error('usePlanner hoort binnen PlannerProvider');
  return planner;
}

export const vindLocatie = (id?: string): Locatie | undefined => LOCATIES.find((l) => l.id === id);

/** De locaties waarvan de prijs al bekend is op de kaart. */
export const KAARTLOCATIES = LOCATIES.filter((l) => l.id !== NIEUW_ID);

export const initiaal = (naam: string) => [...naam][0].toUpperCase();

export function useStem(id: string) {
  const { ik, stemmen, wisselStem } = usePlanner();
  const stemmers = stemmen[id];
  return { stemmers, mee: ik !== null && stemmers.includes(ik), wissel: () => wisselStem(id) };
}
