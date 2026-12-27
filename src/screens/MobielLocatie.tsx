import { useParams } from 'react-router-dom';
import { ActiviteitenUitleg, KiesActiviteit, prijsTekst } from '../components/ActiviteitKeuze';
import { ActiviteitKnop } from '../components/ActiviteitKnop';
import { Foto } from '../components/Foto';
import { MobielScherm } from '../components/Pagina';
import { StemKnop } from '../components/StemKnop';
import { PlaatsActies, Reisplan, Zoekmelding } from '../components/Uitzoeken';
import { Weer } from '../components/Weer';
import { Link, Navigate } from '../lib/nav';
import { usePlanner } from '../lib/planner';
import { euro } from '../lib/tekst';
import { Bronnen, KostenNaam, Kostenuitleg } from './Locatie';
import { Plaats } from './Plaats';

export function MobielLocatie() {
  const { plaatsen } = usePlanner();
  const { id } = useParams();
  const l = plaatsen.find((p) => p.id === id);
  if (!l) return <Navigate to="/" replace />;
  if (!('totaal' in l)) return <Plaats key={l.id} plaats={l} />;
  const o = l.onderzoek;

  return (
    <MobielScherm titel={l.naam} tab="kaart">
      <header className="m-locatiekop">
        <Link to="/">Terug naar de kaart</Link>
        <div>
          <h1>{l.naam}</h1>
          <StemKnop id={l.id} toon="aantal" />
        </div>
      </header>
      <div className="m-plaats"><Zoekmelding id={l.id} reis={o.reis} /></div>
      <Foto naam={l.naam} onderwerpen={o.fotos} mobiel />
      {o.reisplan && <div className="m-lijst"><Reisplan plaats={l} onderzoek={o} /></div>}
      <section className="m-lijst">
        <div className="m-lijst__kop">
          <h2>Wat kost het</h2>
          <strong>{euro(l.totaal)}</strong>
        </div>
        {o.kosten.map((k) => (
          <div key={k.naam} className="m-kosten">
            <div><KostenNaam id={l.id} post={k} onderzoek={o} /></div>
            <span className="grijs">{euro(k.bedrag)} {k.per}</span>
            <strong>{euro(k.bedrag * k.aantal)}</strong>
          </div>
        ))}
        <div className="m-toelichting"><Kostenuitleg onderzoek={o} /></div>
      </section>
      <section className="m-lijst m-lijst--tweede">
        <div className="m-lijst__kop"><h2>Wat is er te doen</h2></div>
        <ActiviteitenUitleg onderzoek={o} />
        {o.activiteiten.map((a) => (
          <div key={a.naam} className="m-activiteit">
            <span className="stapel">
              <strong><ActiviteitKnop id={l.id} activiteit={a} /></strong>
              <small>{a.type}{a.prijs !== undefined && `, ${prijsTekst(a.prijs)}`}</small>
            </span>
            <KiesActiviteit id={l.id} activiteit={a} />
          </div>
        ))}
      </section>
      <div className="m-lijst m-lijst--tweede stapel-24">
        <Weer plaats={l} toelichting={o.periode} rondreis={o.bereik === 'land' || !!o.langs} />
        <Bronnen onderzoek={o} />
      </div>
      <div className="m-acties"><PlaatsActies plaats={l} /></div>
    </MobielScherm>
  );
}
