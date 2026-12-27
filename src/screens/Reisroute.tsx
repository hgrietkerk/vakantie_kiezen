import { Fragment } from 'react';
import { useParams } from 'react-router-dom';
import { RouteVak } from '../components/KaartVak';
import { Keuze } from '../components/Keuze';
import { Pagina } from '../components/Pagina';
import { RouteHerkomst, StopKnoppen, StopToevoegen, VervoerKeuze } from '../components/RouteBewerken';
import { StopKnop } from '../components/StopKnop';
import { Teller } from '../components/Teller';
import { Link, Navigate, useNavigate } from '../lib/nav';
import { MIN_DAGEN } from '../lib/opslag';
import { usePlanner } from '../lib/planner';
import { maakPassend, planRoute, routeStatus } from '../lib/route';
import { duurTekst, nachtenTekst } from '../lib/tekst';

export function Reisroute() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { reis, zetReis, plaatsen, routes, zetStops } = usePlanner();
  const route = routes.find((r) => r.id === id);
  if (!route) return <Navigate to="/routes" replace />;

  const { naam } = route;
  const plaats = plaatsen.find((p) => p.id === route.id);
  const terug = plaats && 'totaal' in plaats && plaats.onderzoek.heenreis !== 'vliegtuig' ? 'Terugreis' : 'Terugvlucht';
  const { stops } = route;
  const { lijst, laatsteDag } = planRoute(stops);
  const over = reis.dagen - laatsteDag;
  const zetDagen = (dagen: number) => zetReis({ ...reis, dagen });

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
      <div className="tussen tussen--onder route__kop">
        <div className="stapel-4">
          <h1 className="titel">Reisroute {naam}</h1>
          <RouteHerkomst route={route} />
          <div><Link to={`/locatie/${route.id}`} className="tekstlink">Kosten en activiteiten van {naam}</Link></div>
        </div>
        <div className="reisduur">
          <strong>Reisduur</strong>
          <Keuze
            variant="vullend"
            opties={(reis.dagen <= 11 ? [3, 7, 10] : [14, 17, 21]).map((n) => ({ waarde: n + 1, label: nachtenTekst(n) }))}
            waarde={reis.dagen}
            kies={zetDagen}
          />
          <Teller
            waarde={reis.dagen}
            min={MIN_DAGEN}
            max={42}
            tekst={duurTekst(reis.dagen)}
            minderLabel="Reisduur een nacht minder"
            meerLabel="Reisduur een nacht meer"
            zet={zetDagen}
          />
        </div>
      </div>
      <div className="status" aria-live="polite">
        <strong>{routeStatus(over)}</strong>
        {over !== 0 && (
          <button
            type="button"
            className="knop knop--accent"
            onClick={() => zetStops(route.id, maakPassend(stops, reis.dagen))}
          >
            Maak de route passend
          </button>
        )}
      </div>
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
