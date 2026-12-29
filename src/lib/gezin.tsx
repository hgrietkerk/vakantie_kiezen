import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Codescherm } from '../screens/Codescherm';
import type { Gezinslid } from '../data/types';
import { api, bewaarCode, CODE_NODIG, herstelSleutel } from './api';
import { actief, EERSTE_GEZIN, isBeheerder, type GezinsWijziging, type Lid, type Overzicht } from './gezinnen';

interface GezinContext extends Overzicht {
  /** Het gezinslid dat dit apparaat gebruikt; null zolang dat niet gekozen is. */
  ik: Gezinslid | null;
  kiesIk: (lid: Gezinslid) => void;
  /** Wie er nu meedoen. */
  leden: Lid[];
  naam: (lid: Gezinslid) => string;
  /** De bovenste van het gezin; die mag vakanties en plaatsen verwijderen. */
  beheerder: boolean;
  /** De beheerder van het eerste gezin; die beheert ook de andere gezinnen. */
  hoofdbeheerder: boolean;
  ververs: () => Promise<void>;
  /** Bewaart een wijziging. Gooit een fout als dat niet lukt; geeft het id van wat er nieuw is. */
  bewaar: (w: GezinsWijziging) => Promise<string | undefined>;
}

const Context = createContext<GezinContext | null>(null);

const ikSleutel = (gezin: string) => (gezin === EERSTE_GEZIN ? 'waarheen-ik' : `waarheen-ik-${gezin}`);

function leesIk(gezin: string): Gezinslid | null {
  try {
    return localStorage.getItem(ikSleutel(gezin));
  } catch {
    return null;
  }
}

export function GezinProvider({ children }: { children: ReactNode }) {
  const [overzicht, setOverzicht] = useState<Overzicht | null>(null);
  const [stand, setStand] = useState<'laden' | 'code' | 'fout' | 'klaar'>('laden');
  /** Wie dit apparaat is, per gezin. */
  const [gekozen, setGekozen] = useState<Record<string, Gezinslid>>({});

  const neemOver = useCallback((o: Overzicht) => {
    if (o.gezin.sleutel) bewaarCode(o.gezin.sleutel);
    setOverzicht(o);
    setStand('klaar');
  }, []);

  const ververs = useCallback(async () => {
    try {
      await herstelSleutel();
      const antwoord = await api('/api/gezin');
      if (antwoord.status === 401) return; // zie CODE_NODIG
      if (!antwoord.ok) throw new Error(`Ophalen mislukt (${antwoord.status})`);
      neemOver(await antwoord.json());
    } catch (e) {
      console.error(e);
      setStand((s) => (s === 'klaar' ? s : 'fout'));
    }
  }, [neemOver]);

  useEffect(() => {
    const vraagCode = () => {
      setOverzicht(null);
      setStand('code');
    };
    const alsZichtbaar = () => {
      if (document.visibilityState === 'visible') void ververs();
    };
    window.addEventListener(CODE_NODIG, vraagCode);
    document.addEventListener('visibilitychange', alsZichtbaar);
    void ververs();
    return () => {
      window.removeEventListener(CODE_NODIG, vraagCode);
      document.removeEventListener('visibilitychange', alsZichtbaar);
    };
  }, [ververs]);

  const waarde = useMemo<GezinContext | null>(() => {
    if (!overzicht) return null;
    const { gezin } = overzicht;
    const leden = actief(gezin);
    const zelf = gekozen[gezin.id] ?? leesIk(gezin.id);
    const ik = leden.find((l) => l.id === zelf)?.id ?? null;
    const beheerder = isBeheerder(gezin, ik);
    return {
      ...overzicht,
      ik,
      leden,
      beheerder,
      hoofdbeheerder: beheerder && overzicht.hoofdgezin,
      kiesIk: (lid) => {
        setGekozen((g) => ({ ...g, [gezin.id]: lid }));
        try {
          localStorage.setItem(ikSleutel(gezin.id), lid);
        } catch {
          // Zonder opslag in de browser geldt de keuze tot het herladen.
        }
      },
      naam: (lid) => gezin.leden.find((l) => l.id === lid)?.naam || lid,
      ververs,
      bewaar: async (w) => {
        const antwoord = await api('/api/gezin', { inhoud: w, lid: ik });
        if (!antwoord.ok) throw new Error(`Bewaren mislukt (${antwoord.status})`);
        const { overzicht: nieuw, nieuw: id } = (await antwoord.json()) as { overzicht: Overzicht; nieuw?: string };
        neemOver(nieuw);
        return id;
      },
    };
  }, [overzicht, gekozen, ververs, neemOver]);

  if (stand === 'code') return <Codescherm ververs={ververs} />;
  if (!waarde) {
    return (
      <main className="laden" aria-live="polite">
        {stand === 'fout' ? (
          <>
            <p>De gegevens konden niet worden geladen.</p>
            <button type="button" className="knop" onClick={() => void ververs()}>Opnieuw proberen</button>
          </>
        ) : (
          <p>Laden…</p>
        )}
      </main>
    );
  }
  return <Context value={waarde}>{children}</Context>;
}

export function useGezin() {
  const gezin = useContext(Context);
  if (!gezin) throw new Error('useGezin hoort binnen GezinProvider');
  return gezin;
}
