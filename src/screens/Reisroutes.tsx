import { Link } from 'react-router-dom';
import { RouteVak } from '../components/KaartVak';
import { Pagina } from '../components/Pagina';
import { StemKnop } from '../components/StemKnop';
import type { Route } from '../data/types';
import { usePlanner } from '../lib/planner';
import { planRoute, routeStatus } from '../lib/route';
import { aantal, dagenTekst, euro, stemmenTekst } from '../lib/tekst';

function RouteKolom({ route }: { route: Route }) {
  const { reis, plaatsen } = usePlanner();
  const plaats = plaatsen.find((p) => p.id === route.id);
  const { lijst, laatsteDag } = planRoute(route.stops);
  const nachtenAanZee = route.stops.reduce((som, s) => som + (s.aanZee ? s.nachten : 0), 0);
  const feiten = [
    ['Totaal', plaats && 'totaal' in plaats ? euro(plaats.totaal) : 'Onbekend'],
    ['Plaatsen', new Set(route.stops.map((s) => s.naam)).size],
    ['Aan zee', aantal(nachtenAanZee, 'nacht', 'nachten')],
  ];

  return (
    <article className="routekolom">
      <RouteVak stops={route.stops} vast />
      <div className="routekolom__inhoud">
        <div className="tussen tussen--vast">
          <h2><Link to={`/locatie/${route.id}`}>{route.naam}</Link></h2>
          <StemKnop id={route.id} toon="stemmen" />
        </div>
        <div className="feiten">
          {feiten.map(([label, waarde]) => (
            <div key={label}>
              <small>{label}</small>
              <strong>{waarde}</strong>
            </div>
          ))}
        </div>
        <div className="stapel">
          {lijst.map((s) => (
            <div key={s.nr} className="stopregel">
              <b>{s.nr}</b>
              <span className="stapel">
                <strong>{s.naam}</strong>
                <small>{s.wat}</small>
              </span>
              <span className="stopregel__dagen">{s.dagen}</span>
            </div>
          ))}
          <div className="stopregel">
            <span />
            <strong>Naar huis</strong>
            <span>Dag {laatsteDag}</span>
          </div>
        </div>
        <div className="tussen routekolom__onder">
          <strong>{routeStatus(reis.dagen - laatsteDag, `Past in ${dagenTekst(reis.dagen)}`)}</strong>
          <Link to={`/routes/${route.id}`} className="knop">Bekijk en pas aan</Link>
        </div>
      </div>
    </article>
  );
}

export function Reisroutes() {
  const { reis, routes, plaatsen, stemmen } = usePlanner();
  const zonderRoute = plaatsen
    .filter((p) => !routes.some((r) => r.id === p.id))
    .sort((a, b) => stemmen[b.id].length - stemmen[a.id].length);
  return (
    <Pagina titel="Reisroutes vergelijken" tab="routes">
      <div className="stapel-4">
        <h1 className="titel">Reisroutes vergelijken</h1>
        <span className="grijs">
          {routes.length
            ? `Elke favoriet heeft een eigen route van maximaal ${dagenTekst(reis.dagen)}.`
            : 'Er zijn nog geen reisroutes. Laat een plaats uitzoeken, dan komt hier een voorstel.'}
        </span>
      </div>
      {routes.length > 0 && <div className="routekolommen">{routes.map((r) => <RouteKolom key={r.id} route={r} />)}</div>}
      {zonderRoute.length > 0 && (
        <section className="stapel-12">
          <h2 className="kop-20">Nog geen route</h2>
          <div className="zonder-route">
            {zonderRoute.map((p) => (
              <div key={p.id}>
                <span className="stapel">
                  <strong className="kaartje__naam">{p.naam}</strong>
                  <small>{'totaal' in p && `${euro(p.totaal)}, `}{stemmenTekst(stemmen[p.id].length)}</small>
                  <small>{'totaal' in p ? 'Laat opnieuw uitzoeken voor een route' : 'Nog niet uitgezocht'}</small>
                </span>
                <Link to={`/locatie/${p.id}`} className="knop">Bekijk</Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </Pagina>
  );
}
