import { Fragment } from 'react';
import { useParams } from 'react-router-dom';
import { RouteVak } from '../components/KaartVak';
import { Keuze } from '../components/Keuze';
import { MobielScherm } from '../components/Pagina';
import { RouteHerkomst, StopKnoppen, StopToevoegen, VervoerKeuze } from '../components/RouteBewerken';
import { StopKnop } from '../components/StopKnop';
import { Link, Navigate, useNavigate } from '../lib/nav';
import { usePlanner } from '../lib/planner';
import { maakPassend, planRoute, routeStatus } from '../lib/route';
import { dagenTekst } from '../lib/tekst';

export function MobielReisroute() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { reis, plaatsen, routes, zetStops } = usePlanner();
  const route = routes.find((r) => r.id === id);
  if (!route) return <Navigate to="/routes" replace />;

  const { naam } = route;
  const plaats = plaatsen.find((p) => p.id === route.id);
  const terug = plaats && 'totaal' in plaats && plaats.onderzoek.heenreis !== 'vliegtuig' ? 'Terugreis' : 'Terugvlucht';
  const { lijst, laatsteDag } = planRoute(route.stops);
  const over = reis.dagen - laatsteDag;

  return (
    <MobielScherm titel={`Reisroute ${naam}`} tab="routes">
      <Keuze
        variant="mobiel"
        opties={routes.map((r) => ({ waarde: r.id, label: r.naam }))}
        waarde={route.id}
        kies={(r) => navigate(`/routes/${r}`)}
      />
      <header className="m-routekop">
        <h1>Reisroute {naam}</h1>
        <span className="grijs">{dagenTekst(reis.dagen)}</span>
        <RouteHerkomst route={route} />
        <Link to={`/locatie/${route.id}`} className="tekstlink">Kosten en activiteiten van {naam}</Link>
      </header>
      {over !== 0 && (
        <div className="m-status">
          <strong>{routeStatus(over)}</strong>
          <button
            type="button"
            className="knop knop--accent"
            onClick={() => zetStops(route.id, maakPassend(route.stops, reis.dagen))}
          >
            Maak de route passend
          </button>
        </div>
      )}
      <RouteVak stops={route.stops} />
      <section className="m-stops">
        {lijst.map((s, i) => (
          <Fragment key={s.nr}>
            {i > 0 && <VervoerKeuze route={route} i={i} />}
            <article>
              <span className="nummer">{s.nr}</span>
              <div className="stapel">
                <span className="m-stops__regel">
                  <StopKnop route={route} stop={s} als="strong" />
                  <span>{s.dagen}</span>
                </span>
                <span className="grijs">{s.wat}</span>
                <StopKnoppen route={route} i={i} />
              </div>
            </article>
          </Fragment>
        ))}
        <article>
          <span className="nummer nummer--leeg" />
          <div className="stapel">
            <span className="m-stops__regel">
              <strong>Naar huis</strong>
              <span>Dag {laatsteDag}</span>
            </span>
            <span className="grijs">{terug}</span>
          </div>
        </article>
      </section>
      <div className="m-toevoegen">
        <StopToevoegen route={route} />
      </div>
    </MobielScherm>
  );
}
