import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Keuze } from '../components/Keuze';
import { Pagina } from '../components/Pagina';
import { Routekaart } from '../components/Routekaart';
import { Teller } from '../components/Teller';
import { usePlanner, vindLocatie } from '../lib/planner';
import { maakPassend, planRoute, routeStatus, verplaats } from '../lib/route';
import { aantal, dagenTekst } from '../lib/tekst';

const PIJL = { op: 'M8 14V3M3 8l5-5 5 5', neer: 'M8 2v11M3 8l5 5 5-5' };

function Pijl({ richting }: { richting: keyof typeof PIJL }) {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
      <path d={PIJL[richting]} fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function Reisroute() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { reis, naam: naamVan, zetReis, routes, zetStops } = usePlanner();
  const route = routes.find((r) => r.id === id);
  if (!route) return <Navigate to="/routes" replace />;

  const naam = vindLocatie(route.id)!.naam;
  const { stops } = route;
  const { lijst, laatsteDag } = planRoute(stops);
  const over = reis.dagen - laatsteDag;
  const zetDagen = (dagen: number) => zetReis({ ...reis, dagen });
  const zetNachten = (i: number, nachten: number) =>
    zetStops(route.id, stops.map((s, j) => (j === i ? { ...s, nachten: Math.max(1, nachten) } : s)));

  return (
    <Pagina titel={`Reisroute ${naam}`} tab="routes">
      <div className="tussen">
        <Keuze
          variant="locatie"
          opties={routes.map((r) => ({ waarde: r.id, label: vindLocatie(r.id)!.naam }))}
          waarde={route.id}
          kies={(r) => navigate(`/routes/${r}`)}
        />
        <Link to="/routes" className="tekstlink">Alle routes vergelijken</Link>
      </div>
      <div className="tussen tussen--onder route__kop">
        <div className="stapel-4">
          <h1 className="titel">Reisroute {naam}</h1>
          <span className="grijs">Iedereen kan de route aanpassen. Laatst gewijzigd door {naamVan(route.door)}.</span>
        </div>
        <div className="reisduur">
          <strong>Reisduur</strong>
          <Keuze
            variant="vullend"
            opties={[14, 17, 21].map((n) => ({ waarde: n, label: dagenTekst(n) }))}
            waarde={reis.dagen}
            kies={zetDagen}
          />
          <Teller
            waarde={reis.dagen}
            min={7}
            max={42}
            tekst={dagenTekst(reis.dagen)}
            minderLabel="Reisduur een dag minder"
            meerLabel="Reisduur een dag meer"
            zet={zetDagen}
          />
        </div>
      </div>
      <div className="kolommen">
        <section className="hoofd stapel">
          <div className="status" aria-live="polite">
            <strong>{routeStatus(over)}</strong>
            {over !== 0 && (
              <button
                type="button"
                className="knop knop--accent"
                onClick={() => zetStops(route.id, maakPassend(stops, reis.dagen))}
              >
                Laat Claude de route passend maken
              </button>
            )}
          </div>
          {lijst.map((s, i) => (
            <article key={s.nr} className="stop">
              <span className="nummer">{s.nr}</span>
              <span className="stop__dagen">{s.dagen}</span>
              <div className="stop__tekst">
                <h2>{s.naam}</h2>
                <span>{s.wat}</span>
              </div>
              <div className="stop__nachten">
                <button type="button" className="vierkant vierkant--44" aria-label={`Nacht minder in ${s.naam}`} onClick={() => zetNachten(i, s.nachten - 1)}>−</button>
                <span>{aantal(s.nachten, 'nacht', 'nachten')}</span>
                <button type="button" className="vierkant vierkant--44" aria-label={`Nacht meer in ${s.naam}`} onClick={() => zetNachten(i, s.nachten + 1)}>+</button>
              </div>
              <div className="stop__volgorde">
                <button type="button" className="vierkant vierkant--44" aria-label={`${s.naam} eerder`} onClick={() => i > 0 && zetStops(route.id, verplaats(stops, i, i - 1))}>
                  <Pijl richting="op" />
                </button>
                <button type="button" className="vierkant vierkant--44" aria-label={`${s.naam} later`} onClick={() => i < stops.length - 1 && zetStops(route.id, verplaats(stops, i, i + 1))}>
                  <Pijl richting="neer" />
                </button>
              </div>
            </article>
          ))}
          <article className="stop stop--huis">
            <span className="nummer nummer--leeg" />
            <span className="stop__dagen">Dag {laatsteDag}</span>
            <div className="stapel">
              <h2>Naar huis</h2>
              <span>{route.huis}</span>
            </div>
          </article>
          <div><button type="button" className="knop">Stop toevoegen</button></div>
        </section>
        <aside className="zij zij--440"><Routekaart route={route} /></aside>
      </div>
    </Pagina>
  );
}
