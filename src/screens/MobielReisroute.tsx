import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Keuze } from '../components/Keuze';
import { MobielScherm } from '../components/Pagina';
import { usePlanner, vindLocatie } from '../lib/planner';
import { maakPassend, planRoute, routeStatus } from '../lib/route';
import { dagenTekst } from '../lib/tekst';

export function MobielReisroute() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { reis, naam: naamVan, routes, zetStops } = usePlanner();
  const route = routes.find((r) => r.id === id);
  if (!route) return <Navigate to="/routes" replace />;

  const naam = vindLocatie(route.id)!.naam;
  const { lijst, laatsteDag } = planRoute(route.stops);
  const over = reis.dagen - laatsteDag;

  return (
    <MobielScherm titel={`Reisroute ${naam}`} tab="routes">
      <Keuze
        variant="mobiel"
        opties={routes.map((r) => ({ waarde: r.id, label: vindLocatie(r.id)!.naam }))}
        waarde={route.id}
        kies={(r) => navigate(`/routes/${r}`)}
      />
      <header className="m-routekop">
        <h1>Reisroute {naam}</h1>
        <span className="grijs">{dagenTekst(reis.dagen)}, laatst gewijzigd door {naamVan(route.door)}</span>
      </header>
      {over !== 0 && (
        <div className="m-status">
          <strong>{routeStatus(over)}</strong>
          <button
            type="button"
            className="knop knop--accent"
            onClick={() => zetStops(route.id, maakPassend(route.stops, reis.dagen))}
          >
            Laat Claude de route passend maken
          </button>
        </div>
      )}
      <section className="m-stops">
        {[
          ...lijst,
          { nr: null, naam: 'Naar huis', dagen: `Dag ${laatsteDag}`, wat: route.huis },
        ].map((s) => (
          <div key={s.nr ?? 'huis'}>
            <span className={s.nr ? 'nummer' : 'nummer nummer--leeg'}>{s.nr}</span>
            <span className="stapel">
              <span className="m-stops__regel">
                <strong>{s.naam}</strong>
                <span>{s.dagen}</span>
              </span>
              <span className="grijs">{s.wat}</span>
            </span>
          </div>
        ))}
      </section>
      <div className="m-toevoegen">
        <button type="button" className="knop">Stop toevoegen</button>
      </div>
    </MobielScherm>
  );
}
