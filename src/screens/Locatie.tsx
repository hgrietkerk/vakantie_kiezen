import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Keuze } from '../components/Keuze';
import { Pagina } from '../components/Pagina';
import { StemKnop } from '../components/StemKnop';
import { ActiviteitenPost, ActiviteitenUitleg, KiesActiviteit, prijsTekst } from '../components/ActiviteitKeuze';
import { ActiviteitKnop } from '../components/ActiviteitKnop';
import { Foto } from '../components/Foto';
import { KostenKnop } from '../components/KostenKnop';
import { PlaatsActies, Reisplan, Zoekmelding } from '../components/Uitzoeken';
import { Weer } from '../components/Weer';
import type { Categorie, Kostenpost, Locatie as LocatieType, Onderzoek } from '../data/types';
import { Link, Navigate } from '../lib/nav';
import { useGezin } from '../lib/gezin';
import { initiaal, usePlanner } from '../lib/planner';
import { euro } from '../lib/tekst';
import { Plaats } from './Plaats';

function Activiteiten({ id, onderzoek }: { id: string; onderzoek: Onderzoek }) {
  const [filter, setFilter] = useState<'Alles' | Categorie>('Alles');
  const soorten = (['Avontuur', 'Strand', 'Natuur', 'Cultuur'] as const).filter((s) => onderzoek.activiteiten.some((a) => a.type === s));
  const filters = ['Alles' as const, ...soorten];
  return (
    <section className="stapel-16">
      <div className="tussen">
        <h2>Wat is er te doen</h2>
        <Keuze opties={filters.map((f) => ({ waarde: f, label: f }))} waarde={filter} kies={setFilter} />
      </div>
      <ActiviteitenUitleg onderzoek={onderzoek} />
      <div className="activiteiten">
        {onderzoek.activiteiten
          .filter((a) => filter === 'Alles' || a.type === filter)
          .map((a) => (
            <div key={a.naam}>
              <small>{a.type}</small>
              <strong><ActiviteitKnop id={id} activiteit={a} /></strong>
              <span>{a.tekst}</span>
              {a.prijs !== undefined && (
                <div className="tussen tussen--vast">
                  <span>{prijsTekst(a.prijs)}</span>
                  <KiesActiviteit id={id} activiteit={a} />
                </div>
              )}
            </div>
          ))}
      </div>
    </section>
  );
}

export function Stemmen({ id }: { id: string }) {
  const { stemmen, naam } = usePlanner();
  const { leden } = useGezin();
  const stemmers = stemmen[id];
  return (
    <section className="blok stapel-14">
      <div className="tussen tussen--vast">
        <h2>Wie wil hierheen?</h2>
        <strong aria-live="polite">{stemmers.length} van {leden.length}</strong>
      </div>
      <div className="tussen">
        <div className="gezin">
          {leden.map(({ id: g }) => {
            const gestemd = stemmers.includes(g);
            return (
              <span
                key={g}
                role="img"
                title={naam(g)}
                aria-label={`${naam(g)} heeft ${gestemd ? '' : 'nog niet '}gestemd`}
                className={gestemd ? 'gestemd' : undefined}
              >
                {initiaal(naam(g))}
              </span>
            );
          })}
        </div>
        <StemKnop id={id} groot />
      </div>
    </section>
  );
}

export const KostenNaam = ({ id, post, onderzoek }: { id: string; post: Kostenpost; onderzoek: Onderzoek }) =>
  post.post === 'activiteiten'
    ? <ActiviteitenPost id={id} post={post} activiteiten={onderzoek.activiteiten} />
    : <KostenKnop id={id} post={post} />;

export function Kostenuitleg({ onderzoek: o }: { onderzoek: Onderzoek }) {
  return (
    <small>
      {o.kostenToelichting}{' '}
      {o.kosten[0].details
        ? 'Kies een onderdeel om te zien waar het bedrag vandaan komt, of om het eenvoudiger of luxer te maken.'
        : 'Laat de plaats opnieuw uitzoeken om per onderdeel de aannames te zien en eenvoudiger of luxer te kiezen.'}
    </small>
  );
}

function Kosten({ id, onderzoek: o }: { id: string; onderzoek: Onderzoek }) {
  return (
    <section className="blok stapel-16">
      <h2>Wat kost het</h2>
      <div className="scroll-x">
        <table className="tabel kosten">
          <thead>
            <tr>
              <th scope="col">Onderdeel</th>
              <th scope="col">Bedrag</th>
              <th scope="col">Aantal</th>
              <th scope="col">Totaal</th>
            </tr>
          </thead>
          <tbody>
            {o.kosten.map((k) => (
              <tr key={k.naam}>
                <th scope="row"><KostenNaam id={id} post={k} onderzoek={o} /></th>
                <td>{euro(k.bedrag)} {k.per}</td>
                <td>{k.aantal} {k.eenheid}</td>
                <td>{euro(k.bedrag * k.aantal)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={3}>Samen</th>
              <td>{euro(o.kosten.reduce((som, k) => som + k.bedrag * k.aantal, 0))}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <Kostenuitleg onderzoek={o} />
    </section>
  );
}

export function Bronnen({ onderzoek: o }: { onderzoek: Onderzoek }) {
  if (!o.bronnen.length) return null;
  return (
    <section className="stapel-8">
      <h2 className="kop-20">Bronnen</h2>
      <ul className="bronnen">
        {o.bronnen.map((b) => (
          <li key={b.url}><a href={b.url} target="_blank" rel="noreferrer">{b.titel}</a></li>
        ))}
      </ul>
    </section>
  );
}

function Uitgezocht({ locatie: l }: { locatie: LocatieType }) {
  const o = l.onderzoek;
  return (
    <div className="kolommen">
      <div className="hoofd stapel-24">
        <Foto naam={l.naam} onderwerpen={o.fotos} />
        <Reisplan plaats={l} onderzoek={o} />
        <Activiteiten id={l.id} onderzoek={o} />
        <Weer plaats={l} toelichting={o.periode} rondreis={o.bereik === 'land' || !!o.langs} />
      </div>
      <aside className="zij zij--440 stapel-24">
        <Stemmen id={l.id} />
        <Kosten id={l.id} onderzoek={o} />
        <section className="blok stapel-12">
          <h2>{o.heenreis === 'vliegtuig' ? 'Vlucht' : 'Heen- en terugreis'}</h2>
          <div className="vluchtregel">
            <span className="stapel">
              <strong>{o.vlucht.traject}</strong>
              <span>{o.vlucht.vertrek}</span>
              <span>{o.vlucht.overstap}</span>
            </span>
            <strong className="vluchtregel__prijs">{euro(l.vlucht)} p.p.</strong>
          </div>
        </section>
        <Bronnen onderzoek={o} />
      </aside>
    </div>
  );
}

export function Locatie() {
  const { naam, plaatsen } = usePlanner();
  const { id } = useParams();
  const l = plaatsen.find((p) => p.id === id);
  if (!l) return <Navigate to="/" replace />;
  if (!('totaal' in l)) return <Plaats key={l.id} plaats={l} />;
  const o = l.onderzoek;

  return (
    <Pagina titel={l.naam} tab="kaart" key={l.id}>
      <div className="tussen tussen--onder">
        <div className="stapel-4">
          <Link to="/" className="terug">Terug naar de kaart</Link>
          <h1 className="titel-groot">{l.naam}</h1>
          <span className="grijs">
            {o.soort}, toegevoegd door {naam(l.door)}. Automatisch uitgezocht op {o.uitgezochtOp}.
          </span>
        </div>
        <div className="knoppen"><PlaatsActies plaats={l} /></div>
      </div>
      <Zoekmelding id={l.id} reis={o.reis} />
      <Uitgezocht locatie={l} />
    </Pagina>
  );
}
