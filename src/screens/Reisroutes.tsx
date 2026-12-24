import { Link } from 'react-router-dom';
import { Pagina } from '../components/Pagina';
import { Routekaart } from '../components/Routekaart';
import { StemKnop } from '../components/StemKnop';
import type { Route } from '../data/types';
import { LOCATIES } from '../data/voorbeeld';
import { usePlanner, vindLocatie } from '../lib/planner';
import { planRoute, routeStatus } from '../lib/route';
import { aantal, dagenTekst, euro, stemmenTekst } from '../lib/tekst';

function RouteKolom({ route }: { route: Route }) {
  const { reis } = usePlanner();
  const locatie = vindLocatie(route.id)!;
  const { lijst, laatsteDag } = planRoute(route.stops);
  const nachtenAanZee = route.stops.reduce((som, s) => som + (s.aanZee ? s.nachten : 0), 0);
  const feiten = [
    ['Totaal', euro(locatie.totaal)],
    ['Plaatsen', new Set(route.stops.map((s) => s.naam)).size],
    ['Aan zee', aantal(nachtenAanZee, 'nacht', 'nachten')],
  ];

  return (
    <article className="routekolom">
      <Routekaart route={route} />
      <div className="routekolom__inhoud">
        <div className="tussen tussen--vast">
          <h2>{locatie.naam}</h2>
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
          <Link to={`/routes/${route.id}`} className="knop">Route aanpassen</Link>
        </div>
      </div>
    </article>
  );
}

export function Reisroutes() {
  const { reis, routes, stemmen } = usePlanner();
  const zonderRoute = LOCATIES.filter((l) => !routes.some((r) => r.id === l.id)).sort(
    (a, b) => a.totaal - b.totaal,
  );
  return (
    <Pagina titel="Reisroutes vergelijken" tab="routes">
      <div className="stapel-4">
        <h1 className="titel">Reisroutes vergelijken</h1>
        <span className="grijs">
          Elke favoriet heeft een eigen route van maximaal {dagenTekst(reis.dagen)}. Voorbeeldbedragen voor 4 personen.
        </span>
      </div>
      <div className="routekolommen">{routes.map((r) => <RouteKolom key={r.id} route={r} />)}</div>
      <section className="stapel-12">
        <h2 className="kop-20">Nog geen route</h2>
        <div className="zonder-route">
          {zonderRoute.map((l) => (
            <div key={l.id}>
              <span className="stapel">
                <strong className="kaartje__naam">{l.naam}</strong>
                <small>{euro(l.totaal)}, {stemmenTekst(stemmen[l.id].length)}</small>
              </span>
              <button type="button" className="knop">Laat Claude een route maken</button>
            </div>
          ))}
        </div>
      </section>
    </Pagina>
  );
}
