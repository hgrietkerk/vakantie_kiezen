import type { Route } from '../data/types';
import { planRoute } from '../lib/route';

export function Routekaart({ route }: { route: Route }) {
  return (
    <div className="routekaart">
      <img src={route.kaart} alt="Kaart met de route" />
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline
          points={route.stops.map((s) => `${s.x},${s.y}`).join(' ')}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.5"
          strokeDasharray="7 5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {planRoute(route.stops).lijst.map((s) => (
        <span key={s.nr} className="nummer" style={{ left: `${s.x}%`, top: `${s.y}%` }}>{s.nr}</span>
      ))}
    </div>
  );
}
