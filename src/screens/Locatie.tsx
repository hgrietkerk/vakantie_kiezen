import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Keuze } from '../components/Keuze';
import { Pagina } from '../components/Pagina';
import { StemKnop } from '../components/StemKnop';
import { PlaatsActies, Zoekmelding } from '../components/Uitzoeken';
import type { Categorie, Locatie as LocatieType, Onderzoek } from '../data/types';
import { GEZIN } from '../lib/opslag';
import { initiaal, usePlanner, vindLocatie } from '../lib/planner';
import { euro } from '../lib/tekst';
import { Plaats } from './Plaats';

function Activiteiten({ onderzoek }: { onderzoek: Onderzoek }) {
  const [filter, setFilter] = useState<'Alles' | Categorie>('Alles');
  const soorten = (['Avontuur', 'Strand', 'Natuur', 'Cultuur'] as const).filter((s) => onderzoek.activiteiten.some((a) => a.type === s));
  const filters = ['Alles' as const, ...soorten];
  return (
    <section className="stapel-16">
      <div className="tussen">
        <h2>Wat is er te doen</h2>
        <Keuze opties={filters.map((f) => ({ waarde: f, label: f }))} waarde={filter} kies={setFilter} />
      </div>
      <div className="activiteiten">
        {onderzoek.activiteiten
          .filter((a) => filter === 'Alles' || a.type === filter)
          .map((a) => (
            <div key={a.naam}>
              <small>{a.type}</small>
              <strong>{a.naam}</strong>
              <span>{a.tekst}</span>
            </div>
          ))}
      </div>
    </section>
  );
}

export function Stemmen({ id }: { id: string }) {
  const { stemmen, naam } = usePlanner();
  const stemmers = stemmen[id];
  return (
    <section className="blok stapel-14">
      <div className="tussen tussen--vast">
        <h2>Wie wil hierheen?</h2>
        <strong aria-live="polite">{stemmers.length} van {GEZIN.length}</strong>
      </div>
      <div className="tussen">
        <div className="gezin">
          {GEZIN.map((g) => {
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

function Kosten({ onderzoek: o }: { onderzoek: Onderzoek }) {
  return (
    <section className="blok stapel-16">
      <h2>Wat kost het</h2>
      <div className="scroll-x">
        <table className="tabel kosten">
          <thead>
            <tr>
              <th scope="col">Onderdeel</th>
              <th scope="col">Gemiddeld</th>
              <th scope="col">Aantal</th>
              <th scope="col">Totaal</th>
            </tr>
          </thead>
          <tbody>
            {o.kosten.map((k) => (
              <tr key={k.naam}>
                <th scope="row">{k.naam}</th>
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
      <small>{o.kostenToelichting}</small>
    </section>
  );
}

export function Bronnen({ onderzoek: o }: { onderzoek: Onderzoek }) {
  if (!o.bronnen?.length) return null;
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

function Uitgezocht({ locatie: l, onderzoek: o }: { locatie: LocatieType; onderzoek: Onderzoek }) {
  return (
    <div className="kolommen">
      <div className="hoofd stapel-24">
        <div className="foto">Foto van {l.naam}</div>
        <Activiteiten onderzoek={o} />
        <section className="tip">
          <h2>In jullie periode</h2>
          <p>{o.periode}</p>
        </section>
      </div>
      <aside className="zij zij--440 stapel-24">
        <Stemmen id={l.id} />
        <Kosten onderzoek={o} />
        <section className="blok stapel-12">
          <h2>{o.reis ? 'Vlucht' : 'Goedkoopste vlucht'}</h2>
          <div className="vluchtregel">
            <span className="stapel">
              <strong>{o.vlucht.traject}</strong>
              <span>{o.vlucht.vertrek}</span>
              <span>{o.vlucht.overstap}</span>
            </span>
            <strong className="vluchtregel__prijs">{euro(l.vlucht)} p.p.</strong>
          </div>
          {!o.reis && <Link to={`/locatie/${l.id}/vluchten`} className="knop">Alle vluchten en link toevoegen</Link>}
        </section>
        <Bronnen onderzoek={o} />
      </aside>
    </div>
  );
}

/** Voor locaties waarvan alleen de prijs en de vlucht bekend zijn. */
function AlleenPrijs({ locatie: l }: { locatie: LocatieType }) {
  return (
    <div className="kolommen">
      <div className="hoofd stapel-24">
        <div className="foto">Foto van {l.naam}</div>
        <section className="tip">
          <h2>Nog geen details</h2>
          <p>Van deze locatie zijn alleen de vluchtprijs en het totaal bekend.</p>
        </section>
      </div>
      <aside className="zij zij--440 stapel-24">
        <Stemmen id={l.id} />
        <section className="blok stapel-12">
          <h2>Wat kost het</h2>
          <div className="vluchtregel"><span>Vlucht</span><strong>{euro(l.vlucht)} p.p.</strong></div>
          <div className="vluchtregel"><span>Totaal</span><strong className="vluchtregel__prijs">{euro(l.totaal)}</strong></div>
          <small>Voorbeeldbedragen. Totaal voor 4 personen, 3 weken.</small>
        </section>
      </aside>
    </div>
  );
}

export function Locatie() {
  const { routes, naam, plaatsen } = usePlanner();
  const { id } = useParams();
  const plaats = plaatsen.find((p) => p.id === id);
  if (plaats && !('totaal' in plaats)) return <Plaats key={plaats.id} plaats={plaats} />;
  const l = plaats ?? vindLocatie(id);
  if (!l) return <Navigate to="/" replace />;
  const o = l.onderzoek;
  const heeftRoute = routes.some((r) => r.id === l.id);

  return (
    <Pagina titel={l.naam} tab="kaart" key={l.id}>
      <div className="tussen tussen--onder">
        <div className="stapel-4">
          <Link to="/" className="terug">Terug naar de kaart</Link>
          <h1 className="titel-groot">{l.naam}</h1>
          <span className="grijs">
            {o
              ? `${o.soort}, toegevoegd door ${naam(l.door)}. Uitgezocht door Claude op ${o.uitgezochtOp}.`
              : `Toegevoegd door ${naam(l.door)}.`}
          </span>
        </div>
        <div className="knoppen">
          {plaats && <PlaatsActies plaats={plaats} opnieuw />}
          {!plaats && <Link to={heeftRoute ? `/routes/${l.id}` : '/routes'} className="knop knop--accent">Maak reisroute</Link>}
        </div>
      </div>
      {plaats && <Zoekmelding id={plaats.id} reis={o?.reis} />}
      {o ? <Uitgezocht locatie={l} onderzoek={o} /> : <AlleenPrijs locatie={l} />}
    </Pagina>
  );
}
