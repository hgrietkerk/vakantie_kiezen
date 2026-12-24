import { Link, Navigate, useParams } from 'react-router-dom';
import { MobielScherm } from '../components/Pagina';
import { StemKnop } from '../components/StemKnop';
import { PlaatsActies, Zoekmelding } from '../components/Uitzoeken';
import { usePlanner, vindLocatie } from '../lib/planner';
import { euro } from '../lib/tekst';
import { Bronnen } from './Locatie';
import { Plaats } from './Plaats';

export function MobielLocatie() {
  const { routes, plaatsen } = usePlanner();
  const { id } = useParams();
  const plaats = plaatsen.find((p) => p.id === id);
  if (plaats && !('totaal' in plaats)) return <Plaats key={plaats.id} plaats={plaats} />;
  const l = plaats ?? vindLocatie(id);
  if (!l) return <Navigate to="/" replace />;
  const o = l.onderzoek;
  const kosten = o?.kosten ?? [{ naam: 'Vlucht', bedrag: l.vlucht, per: 'p.p.', aantal: 4, eenheid: 'personen' }];
  const route = routes.some((r) => r.id === l.id) ? `/routes/${l.id}` : '/routes';

  return (
    <MobielScherm titel={l.naam} tab="kaart">
      <header className="m-locatiekop">
        <Link to="/">Terug naar de kaart</Link>
        <div>
          <h1>{l.naam}</h1>
          <StemKnop id={l.id} toon="aantal" />
        </div>
      </header>
      {plaats && <div className="m-plaats"><Zoekmelding id={plaats.id} reis={o?.reis} /></div>}
      <div className="foto foto--mobiel">Foto van {l.naam}</div>
      <section className="m-lijst">
        <div className="m-lijst__kop">
          <h2>Wat kost het</h2>
          <strong>{euro(l.totaal)}</strong>
        </div>
        {kosten.map((k) => (
          <div key={k.naam} className="m-kosten">
            <strong>{k.naam}</strong>
            <span className="grijs">{euro(k.bedrag)} {k.per}</span>
            <strong>{euro(k.bedrag * k.aantal)}</strong>
          </div>
        ))}
      </section>
      {o && (
        <section className="m-lijst m-lijst--tweede">
          <div className="m-lijst__kop"><h2>Wat is er te doen</h2></div>
          {o.activiteiten.filter((a) => a.kort).map((a) => (
            <div key={a.naam} className="m-activiteit">
              <strong>{a.kort}</strong>
              <span className="grijs">{a.type}</span>
            </div>
          ))}
        </section>
      )}
      {o?.reis && (
        <section className="m-lijst m-lijst--tweede stapel-12">
          <p>{o.periode}</p>
          <small>{o.kostenToelichting}</small>
          <Bronnen onderzoek={o} />
        </section>
      )}
      <div className="m-acties">
        {plaats && <PlaatsActies plaats={plaats} opnieuw />}
        {o && !plaats && <Link to={`/locatie/${l.id}/vluchten`} className="knop">Vluchten</Link>}
        {!plaats && <Link to={route} className="knop knop--accent">Maak reisroute</Link>}
      </div>
    </MobielScherm>
  );
}
