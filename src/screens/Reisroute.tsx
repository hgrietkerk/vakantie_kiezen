import { Fragment } from 'react';
import { useParams } from 'react-router-dom';
import { RouteVak } from '../components/KaartVak';
import { Keuze } from '../components/Keuze';
import { Pagina } from '../components/Pagina';
import { RouteHerkomst, StopKnoppen, StopToevoegen, VervoerKeuze } from '../components/RouteBewerken';
import { StopKnop } from '../components/StopKnop';
import { Link, Navigate, useNavigate } from '../lib/nav';
import { usePlanner } from '../lib/planner';
import { maakPassend, planRoute, routeStatus } from '../lib/route';

export function Reisroute() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { reis, plaatsen, routes, zetStops } = usePlanner();
  const route = routes.find((r) => r.id === id);
  if (!route) return <Navigate to="/routes" replace />;

  const { naam } = route;
  const plaats = plaatsen.find((p) => p.id === route.id);
  const terug = plaats && 'totaal' in plaats && plaats.onderzoek.heenreis !== 'vliegtuig' ? 'Terugreis' : 'Terugvlucht';
  const { stops } = route;
  const { lijst, laatsteDag } = planRoute(stops);
  const over = reis.dagen - laatsteDag;

  return (
    <Pagina titel={`Reisroute ${naam}`} tab="routes">
      <div className="tussen">
        <Keuze
          variant="locatie"
          opties={routes.map((r) => ({ waarde: r.id, label: r.naam }))}
          waarde={route.id}
          kies={(r) => navigate(`/routes/${r}`)}
        />
        <Link to="/routes" className="tekstlink">Alle routes vergelijken</Link>
      </div>
      <div className="stapel-4">
        <h1 className="titel">Reisroute {naam}</h1>
        <RouteHerkomst route={route} />
        <div><Link to={`/locatie/${route.id}`} className="tekstlink">Kosten en activiteiten van {naam}</Link></div>
      </div>
      {over !== 0 && (
        <div className="status">
          <strong>{routeStatus(over)}</strong>
          <button
            type="button"
            className="knop knop--accent"
            onClick={() => zetStops(route.id, maakPassend(stops, reis.dagen))}
          >
            Maak de route passend
          </button>
        </div>
      )}
      <RouteVak stops={stops} />
      <section className="stapel">
        {lijst.map((s, i) => (
          <Fragment key={s.nr}>
            {i > 0 && <VervoerKeuze route={route} i={i} />}
            <article className="stop">
              <span className="nummer">{s.nr}</span>
              <span className="stop__dagen">{s.dagen}</span>
              <div className="stop__tekst">
                <StopKnop route={route} stop={s} als="h2" />
                <span>{s.wat}</span>
              </div>
              <StopKnoppen route={route} i={i} />
            </article>
          </Fragment>
        ))}
        <article className="stop stop--huis">
          <span className="nummer nummer--leeg" />
          <span className="stop__dagen">Dag {laatsteDag}</span>
          <div className="stapel">
            <h2>Naar huis</h2>
            <span>{terug}</span>
          </div>
        </article>
        <StopToevoegen route={route} />
      </section>
    </Pagina>
  );
}
