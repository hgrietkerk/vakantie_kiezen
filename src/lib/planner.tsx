import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Bereik, Gezinslid, Locatie, Niveau, Plaats, PostId, Reis, Route, Stop } from '../data/types';
import { GEZIN, STANDAARD_REIS, type Betaalwijze } from './opslag';
import { allesOp, isBezig, maakLocatie } from './uitslag';
import { useOpslag, type Fout } from './useOpslag';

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
  /** Plaatsen die het gezin zelf heeft toegevoegd, op naam; met prijzen als ze zijn uitgezocht. */
  plaatsen: (Plaats | Locatie)[];
  /** De plaats op de lijst die hiermee overeenkomt, als die er al is. */
  bestaande: (p: Pick<Plaats, 'id' | 'naam' | 'land'>) => Plaats | undefined;
  voegToe: (p: Omit<Plaats, 'door'>) => void;
  /** Wijzigt de naam, de plek of wie de plaats heeft toegevoegd. */
  wijzigPlaats: (id: string, deel: Partial<Omit<Plaats, 'id'>>) => void;
  verwijder: (ids: string[]) => void;
  zoekUit: (id: string, bereik: Bereik, langs?: string) => void;
  /** Kiest voor het hele gezin hoe eenvoudig of luxe een kostenpost wordt. */
  kiesNiveau: (id: string, post: PostId, niveau: Niveau) => void;
  /** Het niveau waarop alle plaatsen worden doorgerekend; null als de keuzes per plaats gelden. */
  vergelijk: Niveau | null;
  zetVergelijk: (niveau: Niveau | null) => void;
  /** Telt een activiteit mee in de kosten, voor het hele gezin. */
  kiesActiviteit: (id: string, naam: string, kies: boolean) => void;
  zoekstand: (id: string) => { bezig: boolean; fout: boolean };
  routes: Route[];
  zetStops: (id: string, stops: Stop[]) => void;
  /** Zet de route uit het onderzoek terug. */
  herstelRoute: (id: string) => void;
  betaalwijze: Betaalwijze;
  eigenSleutel: boolean;
  zetBetaalwijze: (betaalwijze: Betaalwijze) => void;
}

const MELDING: Record<Fout, string> = {
  laden: 'Geen verbinding. Je ziet mogelijk niet de laatste keuzes.',
  bewaren: 'Je laatste wijziging is niet bewaard. Probeer het opnieuw.',
  limietDag: 'Het maximum aantal plaatsen voor vandaag is uitgezocht. Morgen kan het weer.',
  limietMaand: 'Het maximum aantal plaatsen voor deze maand is uitgezocht. Volgende maand kan het weer.',
};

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
    const { vergelijk } = opslag;
    const plaatsen = Object.values(opslag.plaatsen)
      .map((p) => (opslag.uitslagen[p.id] ? maakLocatie(p, opslag.uitslagen[p.id], vergelijk ? allesOp(vergelijk) : opslag.niveaus[p.id], opslag.activiteiten[p.id]) : p))
      .sort((a, b) => a.naam.localeCompare(b.naam, 'nl'));
    const stemmen = Object.fromEntries(plaatsen.map((l) => [l.id, opslag.stemmen[l.id] ?? []]));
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
      reis: opslag.reis ?? STANDAARD_REIS,
      zetReis: (reis) => wijzig({ soort: 'reis', reis }),
      stemmen,
      wisselStem: (locatie) =>
        ik && wijzig({ soort: 'stem', locatie, lid: ik, voor: !stemmen[locatie].includes(ik) }),
      plaatsen,
      bestaande: (p) => plaatsen.find((a) => a.id === p.id || (a.naam === p.naam && a.land === p.land)),
      voegToe: ({ id, naam, land, lat, lon }) =>
        ik && wijzig({ soort: 'plaats', plaats: { id, naam, land, lat, lon, door: ik } }),
      wijzigPlaats: (id, deel) => wijzig({ soort: 'plaats', plaats: { ...opslag.plaatsen[id], ...deel } }),
      verwijder: (ids) => wijzig({ soort: 'plaatsWeg', ids }),
      zoekUit: (id, bereik, langs) => wijzig({ soort: 'uitzoeken', id, bereik, langs }),
      kiesNiveau: (id, post, niveau) => wijzig({ soort: 'niveau', id, post, niveau }),
      vergelijk: vergelijk ?? null,
      zetVergelijk: (niveau) => wijzig({ soort: 'vergelijk', niveau }),
      kiesActiviteit: (id, naam, kies) => wijzig({ soort: 'activiteit', id, naam, kies }),
      zoekstand: (id) => {
        const stand = opslag.uitzoeken[id];
        const bezig = isBezig(stand);
        return { bezig, fout: !!stand && !bezig };
      },
      routes: plaatsen
        .flatMap(({ id, naam }): Route[] => {
          const voorstel = opslag.uitslagen[id]?.route;
          if (opslag.routes[id]) return [{ id, naam, ...opslag.routes[id] }];
          return voorstel?.length ? [{ id, naam, stops: voorstel }] : [];
        })
        .sort((a, b) => stemmen[b.id].length - stemmen[a.id].length),
      zetStops: (route, stops) => ik && wijzig({ soort: 'route', route, stops, door: ik }),
      herstelRoute: (route) => wijzig({ soort: 'routeWeg', route }),
      betaalwijze: opslag.betaalwijze ?? 'netlify',
      eigenSleutel: !!opslag.eigenSleutel,
      zetBetaalwijze: (betaalwijze) => wijzig({ soort: 'betaalwijze', betaalwijze }),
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
          {MELDING[fout]}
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

export const initiaal = (naam: string) => [...naam][0].toUpperCase();

export function useStem(id: string) {
  const { ik, stemmen, wisselStem } = usePlanner();
  const stemmers = stemmen[id];
  return { stemmers, mee: ik !== null && stemmers.includes(ik), wissel: () => wisselStem(id) };
}
