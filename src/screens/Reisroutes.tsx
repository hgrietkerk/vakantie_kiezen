import { RouteVak } from '../components/KaartVak';
import { Pagina } from '../components/Pagina';
import { StemKnop } from '../components/StemKnop';
import type { Route } from '../data/types';
import { Link } from '../lib/nav';
import { usePlanner } from '../lib/planner';
import { alleRitten, maxRijuren, urenTekst } from '../lib/rit';
import { planRoute, routeStatus } from '../lib/route';
import { aantal, euro, stemmenTekst } from '../lib/tekst';

function RouteKolom({ route }: { route: Route }) {
  const { reis, plaatsen } = usePlanner();
  const plaats = plaatsen.find((p) => p.id === route.id);
  const { lijst, laatsteDag } = planRoute(route.stops);
  const nachtenAanZee = route.stops.reduce((som, s) => som + (s.aanZee ? s.nachten : 0), 0);
  const langste = Math.max(0, ...alleRitten(route.stops, plaats && 'totaal' in plaats ? plaats.onderzoek.terugrit : undefined).map((r) => r.uren));
  const feiten = [
    ['Totaal', plaats && 'totaal' in plaats ? euro(plaats.totaal) : 'Onbekend'],
    ['Plaatsen', new Set(route.stops.map((s) => s.naam)).size],
    ['Aan zee', aantal(nachtenAanZee, 'nacht', 'nachten')],
    ...(langste ? [['Langste rit', urenTekst(langste)]] : []),
  ];

  return (
    <article className="routekolom">
      <RouteVak route={route} vast />
      <div className="routekolom__inhoud">
        <div className="tussen tussen--vast">
          <h2><Link to={`/routes/${route.id}`}>{route.naam}</Link></h2>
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
          <strong>{[routeStatus(reis.dagen - laatsteDag), langste > maxRijuren(reis) && 'Rit te lang voor één dag'].filter(Boolean).join('. ')}</strong>
          <Link to={`/routes/${route.id}`} className="knop">Bekijk en pas aan</Link>
        </div>
      </div>
    </article>
  );
}

export function Reisroutes() {
  const { routes, plaatsen, stemmen } = usePlanner();
  const zonderRoute = plaatsen
    .filter((p) => !routes.some((r) => r.id === p.id))
    .sort((a, b) => stemmen[b.id].length - stemmen[a.id].length);
  return (
    <Pagina titel="Vergelijken reisroutes" tab="routes">
      <div className="stapel-4">
        <h1 className="titel">Vergelijken reisroutes</h1>
        <span className="grijs">
          {routes.length
            ? 'Alle voorgestelde routes per reisdoel op een rij.'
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
