import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Gezinslid, Locatie, Reis, Route, Stop } from '../data/types';
import { IK, LOCATIES, NIEUW_ID, REIS, ROUTES, STEMMEN } from '../data/voorbeeld';

interface Planner {
  reis: Reis;
  zetReis: (reis: Reis) => void;
  stemmen: Record<string, Gezinslid[]>;
  wisselStem: (id: string) => void;
  /** Of Claude bezig is de nieuwe plaats uit te zoeken. */
  bezig: boolean;
  startUitzoeken: () => void;
  routes: Route[];
  zetStops: (id: string, stops: Stop[]) => void;
}

const PlannerContext = createContext<Planner | null>(null);

export function PlannerProvider({ children }: { children: ReactNode }) {
  const [reis, zetReis] = useState(REIS);
  const [stemmen, setStemmen] = useState(STEMMEN);
  const [bezig, setBezig] = useState(false);
  const [routes, setRoutes] = useState(ROUTES);

  const planner = useMemo<Planner>(
    () => ({
      reis,
      zetReis,
      stemmen,
      wisselStem: (id) =>
        setStemmen((alle) => {
          const s = alle[id];
          return { ...alle, [id]: s.includes(IK) ? s.filter((x) => x !== IK) : [...s, IK].sort() };
        }),
      bezig,
      startUitzoeken: () => setBezig(true),
      routes,
      zetStops: (id, stops) =>
        setRoutes((alle) => alle.map((r) => (r.id === id ? { ...r, stops, door: IK } : r))),
    }),
    [reis, stemmen, bezig, routes],
  );

  return <PlannerContext value={planner}>{children}</PlannerContext>;
}

export function usePlanner() {
  const planner = useContext(PlannerContext);
  if (!planner) throw new Error('usePlanner hoort binnen PlannerProvider');
  return planner;
}

export const vindLocatie = (id?: string): Locatie | undefined => LOCATIES.find((l) => l.id === id);

/** De locaties waarvan de prijs al bekend is op de kaart. */
export const KAARTLOCATIES = LOCATIES.filter((l) => l.id !== NIEUW_ID);

export function useStem(id: string) {
  const { stemmen, wisselStem } = usePlanner();
  const stemmers = stemmen[id];
  return { stemmers, mee: stemmers.includes(IK), wissel: () => wisselStem(id) };
}
