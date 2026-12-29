import { Fragment } from 'react';
import { useParams } from 'react-router-dom';
import { RouteVak } from '../components/KaartVak';
import { Keuze } from '../components/Keuze';
import { MobielScherm } from '../components/Pagina';
import { RouteHerkomst, StopKnoppen, StopToevoegen, VervoerKeuze } from '../components/RouteBewerken';
import { RitTekst, RittenMelding, RitVanHuis } from '../components/Ritregel';
import { StopKnop } from '../components/StopKnop';
import { Link, Navigate, useNavigate } from '../lib/nav';
import { usePlanner } from '../lib/planner';
import { ritNaar, ritNaarHuis } from '../lib/rit';
import { maakPassend, planRoute, routeStatus } from '../lib/route';
import { duurTekst } from '../lib/tekst';

export function MobielReisroute() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { reis, plaatsen, routes, zetStops } = usePlanner();
  const route = routes.find((r) => r.id === id);
  if (!route) return <Navigate to="/routes" replace />;

  const { naam } = route;
  const plaats = plaatsen.find((p) => p.id === route.id);
  const { lijst, laatsteDag } = planRoute(route.stops);
  const terugrit = plaats && 'totaal' in plaats ? plaats.onderzoek.terugrit : undefined;
  const vanHuis = ritNaar(route.stops[0], undefined);
  const naarHuis = ritNaarHuis(route.stops, terugrit);
  const vliegt = !naarHuis && !(plaats && 'totaal' in plaats && plaats.onderzoek.heenreis !== 'vliegtuig');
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
        <span className="grijs">{duurTekst(reis.dagen)}</span>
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
      <RittenMelding route={route} terug={terugrit} />
      <RouteVak route={route} />
      <section className="m-stops">
        {lijst.map((s, i) => (
          <Fragment key={s.nr}>
            {i > 0 ? <VervoerKeuze route={route} i={i} /> : vanHuis && <RitVanHuis rit={vanHuis} />}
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
            <span className="grijs">{vliegt ? 'Terugvlucht' : 'Terugreis'}</span>
            {naarHuis && <RitTekst rit={naarHuis} />}
          </div>
        </article>
      </section>
      <div className="m-toevoegen">
        <StopToevoegen route={route} />
      </div>
    </MobielScherm>
  );
}
