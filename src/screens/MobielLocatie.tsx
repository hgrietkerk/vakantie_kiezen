import { Link, Navigate, useParams } from 'react-router-dom';
import { MobielScherm } from '../components/Pagina';
import { StemKnop } from '../components/StemKnop';
import { usePlanner, vindLocatie } from '../lib/planner';
import { euro } from '../lib/tekst';

export function MobielLocatie() {
  const { routes } = usePlanner();
  const l = vindLocatie(useParams().id);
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
      <div className="m-acties">
        {o && <Link to={`/locatie/${l.id}/vluchten`} className="knop">Vluchten</Link>}
        <Link to={route} className="knop knop--accent">Maak reisroute</Link>
      </div>
    </MobielScherm>
  );
}
