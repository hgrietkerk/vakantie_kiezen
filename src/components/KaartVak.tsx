import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from 'react';
import type { Route } from '../data/types';
import { VERVOER } from '../lib/opslag';
import { planRoute } from '../lib/route';
import type { RoutekaartProps } from './Routekaart';
import { StopVenster } from './StopKnop';
import { VervoerIcoon, VERVOERNAAM } from './Vervoer';
import type { KaartProps } from './Wereldkaart';

const Mislukt = () => (
  <div className="wereld__fout">
    <button type="button" className="knop" onClick={() => window.location.reload()}>Kaart opnieuw laden</button>
  </div>
);

// De kaartbibliotheek is groot en alleen hier nodig, dus die komt later binnen.
// Lukt dat niet, dan blijft de rest van de pagina werken.
const laad = <P,>(haal: () => Promise<{ default: ComponentType<P> }>) =>
  lazy(() =>
    haal().catch((e: unknown) => {
      console.error(e);
      return { default: Mislukt as ComponentType<P> };
    }),
  );
const Wereldkaart = laad<KaartProps>(() => import('./Wereldkaart'));
const Routekaart = laad<RoutekaartProps>(() => import('./Routekaart'));

const laden = <p className="wereld__fout">Kaart laden…</p>;

export const KaartVak = (props: KaartProps) => (
  <Suspense fallback={laden}>
    <Wereldkaart {...props} />
  </Suspense>
);

/** De routekaart met uitleg van de iconen. Bestaat alleen als hij in beeld is: een browser kan maar weinig kaarten tegelijk aan. */
export function RouteVak({ route, vast }: { route: Route; vast?: boolean }) {
  const { stops } = route;
  const vak = useRef<HTMLDivElement>(null);
  const [gekozen, setGekozen] = useState<string | null>(null);
  const [inBeeld, setInBeeld] = useState(false);
  useEffect(() => {
    const kijker = new IntersectionObserver(([e]) => setInBeeld(e.isIntersecting), { rootMargin: '100px' });
    kijker.observe(vak.current!);
    return () => kijker.disconnect();
  }, []);
  const opPlek = planRoute(stops).lijst.filter((s) => s.naam === gekozen);
  const gebruikt = VERVOER.filter((v) => stops.slice(1).some((s) => s.vervoer === v));

  return (
    <div className={vast ? 'routekaart routekaart--vast' : 'routekaart'}>
      <div ref={vak} className="wereld">
        {inBeeld && (
          <Suspense fallback={laden}>
            <Routekaart stops={stops} vast={vast} kies={setGekozen} />
          </Suspense>
        )}
      </div>
      {gebruikt.length > 0 && (
        <ul className="routekaart__uitleg" aria-label="Vervoer op de kaart">
          {gebruikt.map((v) => <li key={v}><VervoerIcoon vervoer={v} />{VERVOERNAAM[v]}</li>)}
        </ul>
      )}
      {opPlek.length > 0 && (
        // Wie snel een andere plaats kiest, houdt dat venster open als het vorige nog sluit.
        <StopVenster key={gekozen} route={route} stops={opPlek} sluit={() => setGekozen((nu) => (nu === gekozen ? null : nu))} />
      )}
    </div>
  );
}
