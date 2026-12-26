import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Keuze } from '../components/Keuze';
import { NAAM } from '../components/KostenKnop';
import { MobielScherm, Pagina } from '../components/Pagina';
import type { Gezinslid, Locatie, Plaats } from '../data/types';
import { GEZIN, LIMIET } from '../lib/opslag';
import { usePlanner } from '../lib/planner';
import { aantal, dagenTekst, euro, stemmenTekst } from '../lib/tekst';
import { useMobiel } from '../lib/useMobiel';

type Kolom = 'naam' | 'totaal' | 'stemmen';

const isUitgezocht = (p: Plaats | Locatie): p is Locatie => 'totaal' in p;
const perPersoon = (p: Locatie) => Math.round(p.totaal / p.onderzoek.reis.personen);

function Kengetallen() {
  const { plaatsen, stemmen } = usePlanner();
  const metPrijs = plaatsen.filter(isUitgezocht).sort((a, b) => a.totaal - b.totaal);
  const goedkoopste = metPrijs[0];
  const gemiddeld = metPrijs.reduce((som, p) => som + p.totaal, 0) / metPrijs.length;
  const meeste = Math.max(0, ...plaatsen.map((p) => stemmen[p.id].length));
  const favorieten = meeste ? plaatsen.filter((p) => stemmen[p.id].length === meeste) : [];

  const blokken: [string, string, string][] = [
    ['Plaatsen', String(plaatsen.length), `${metPrijs.length} uitgezocht`],
    ['Goedkoopste', goedkoopste ? euro(goedkoopste.totaal) : '–', goedkoopste?.naam ?? 'Nog geen prijzen'],
    ['Gemiddeld', goedkoopste ? euro(Math.round(gemiddeld)) : '–', 'Totaal per reis'],
    ['Favoriet', favorieten.length ? favorieten.map((p) => p.naam).join(', ') : '–', meeste ? stemmenTekst(meeste) : 'Nog geen stemmen'],
  ];
  return (
    <dl className="kengetallen">
      {blokken.map(([naam, waarde, uitleg]) => (
        <div key={naam}>
          <dt>{naam}</dt>
          <dd><strong>{waarde}</strong></dd>
          <dd className="grijs">{uitleg}</dd>
        </div>
      ))}
    </dl>
  );
}

function PrijsKeuze() {
  const { vergelijk, zetVergelijk } = usePlanner();
  return (
    <section className="stapel-8">
      <h2 className="kop-20">Toon totale kosten bij</h2>
      <Keuze
        opties={[
          { waarde: 'keuze', label: 'Per plaats' },
          { waarde: 'eenvoudig', label: 'Goedkoopst' },
          { waarde: 'gemiddeld', label: 'Gemiddeld' },
          { waarde: 'luxe', label: 'Luxe' },
        ]}
        waarde={vergelijk ?? 'keuze'}
        kies={(w) => zetVergelijk(w === 'keuze' ? null : w)}
      />
      <small>
        {vergelijk
          ? `Vlucht, overnachten, vervoer en eten staan voor elke plaats op ${NAAM[vergelijk]}, in de hele app en voor het hele gezin. Jullie keuzes per plaats blijven bewaard.`
          : 'Elke plaats telt met wat jullie daar zelf kozen. Is er niets gekozen, dan is dat gemiddeld.'}
      </small>
    </section>
  );
}

function BetaalKeuze() {
  const { betaalwijze, eigenSleutel, zetBetaalwijze } = usePlanner();
  return (
    <section className="stapel-8">
      <h2 className="kop-20">Uitzoeken betalen met</h2>
      {eigenSleutel && (
        <Keuze
          opties={[
            { waarde: 'eigen', label: 'Eigen API-sleutel' },
            { waarde: 'netlify', label: 'Netlify-tegoed' },
          ]}
          waarde={betaalwijze}
          kies={zetBetaalwijze}
        />
      )}
      <small>
        {!eigenSleutel
          ? 'Het uitzoeken gaat van het Netlify-tegoed. Er is geen eigen API-sleutel ingesteld.'
          : betaalwijze === 'eigen'
            ? 'De kosten gaan rechtstreeks naar het account van de sleutel, niet van het Netlify-tegoed.'
            : 'De kosten gaan van het Netlify-tegoed. Is dat op, dan is de site niet meer bereikbaar.'}
        {' '}Zo kunnen jullie maximaal {LIMIET[betaalwijze].dag} plaatsen per dag en {LIMIET[betaalwijze].maand} per maand laten uitzoeken.
      </small>
    </section>
  );
}

/** Wie de plaats heeft toegevoegd, om te corrigeren als iemand op een ander apparaat zat. */
function DoorKeuze({ plaats: p }: { plaats: Plaats }) {
  const { naam, zetDoor } = usePlanner();
  return (
    <label>
      <span className="verborgen">{p.naam} toegevoegd door</span>
      <select className="beheer__door" value={p.door} onChange={(e) => zetDoor(p.id, e.target.value as Gezinslid)}>
        {GEZIN.map((lid) => <option key={lid} value={lid}>{naam(lid)}</option>)}
      </select>
    </label>
  );
}

function Scherm({ children }: { children: ReactNode }) {
  return useMobiel() ? (
    <MobielScherm titel="Beheer" tab="beheer"><div className="inhoud m-beheer">{children}</div></MobielScherm>
  ) : (
    <Pagina titel="Beheer" tab="beheer">{children}</Pagina>
  );
}

/** Alle plaatsen met hun kosten, om te vergelijken en op te ruimen. */
export function Beheer() {
  const { plaatsen, stemmen, zoekstand, verwijder, vergelijk } = usePlanner();
  const [gekozen, setGekozen] = useState<ReadonlySet<string>>(new Set());
  const [sorteer, setSorteer] = useState<{ kolom: Kolom; af: boolean }>({ kolom: 'naam', af: false });

  // Een ander gezinslid kan intussen een gekozen plaats hebben verwijderd.
  const weg = plaatsen.filter((p) => gekozen.has(p.id));
  const alles = plaatsen.length > 0 && weg.length === plaatsen.length;

  const lijst = [...plaatsen].sort((a, b) => {
    const richting = sorteer.af ? -1 : 1;
    if (sorteer.kolom === 'stemmen') return richting * (stemmen[a.id].length - stemmen[b.id].length);
    if (sorteer.kolom === 'naam') return richting * a.naam.localeCompare(b.naam, 'nl');
    // Plaatsen zonder prijs staan altijd achteraan.
    if (!isUitgezocht(a) || !isUitgezocht(b)) return Number(isUitgezocht(b)) - Number(isUitgezocht(a));
    return richting * (a.totaal - b.totaal);
  });

  const wissel = (id: string) => {
    const nieuw = new Set(gekozen);
    if (!nieuw.delete(id)) nieuw.add(id);
    setGekozen(nieuw);
  };

  const verwijderGekozen = () => {
    const namen = weg.map((p) => p.naam).join(', ');
    if (!window.confirm(`${namen} verwijderen, met alle stemmen, kosten en routes? Dit kan niet ongedaan worden gemaakt.`)) return;
    verwijder(weg.map((p) => p.id));
    setGekozen(new Set());
  };

  const kop = (kolom: Kolom, label: string) => {
    const actief = sorteer.kolom === kolom;
    return (
      <th scope="col" className={`beheer__${kolom}`} aria-sort={actief ? (sorteer.af ? 'descending' : 'ascending') : undefined}>
        <button type="button" onClick={() => setSorteer({ kolom, af: actief ? !sorteer.af : kolom === 'stemmen' })}>
          {label}<span aria-hidden="true">{actief ? (sorteer.af ? ' ↓' : ' ↑') : ''}</span>
        </button>
      </th>
    );
  };

  return (
    <Scherm>
      <div className="stapel-4">
        <h1 className="titel">Beheer</h1>
        <span className="grijs">
          {plaatsen.length ? 'Alle gekozen plaatsen. Klik op een plaats voor alle details.' : 'Nog geen plaatsen. Voeg er een toe op de kaart.'}
        </span>
      </div>
      {plaatsen.length > 0 && (
        <>
          <PrijsKeuze />
          <Kengetallen />
          <div className="status beheer__balk">
            <strong aria-live="polite">{weg.length ? `${aantal(weg.length, 'plaats', 'plaatsen')} gekozen` : 'Kies plaatsen om te verwijderen'}</strong>
            <button type="button" className="knop knop--accent" disabled={!weg.length} onClick={verwijderGekozen}>
              {weg.length ? `Verwijder ${aantal(weg.length, 'plaats', 'plaatsen')}` : 'Verwijderen'}
            </button>
          </div>
          <table className="tabel beheer">
            <thead>
              <tr>
                <th scope="col" className="beheer__vink">
                  <label>
                    <input type="checkbox" checked={alles} onChange={() => setGekozen(new Set(alles ? [] : plaatsen.map((p) => p.id)))} />
                    <span className="verborgen">Alles kiezen</span>
                  </label>
                </th>
                {kop('naam', 'Plaats')}
                {kop('totaal', 'Totaal')}
                <th scope="col" className="beheer__breed">Per persoon</th>
                <th scope="col" className="beheer__breed">Vlucht p.p.</th>
                <th scope="col" className="beheer__breed">Berekend voor</th>
                {kop('stemmen', 'Stemmen')}
                <th scope="col" className="beheer__breed">Toegevoegd door</th>
              </tr>
            </thead>
            <tbody>
              {lijst.map((p) => {
                const u = isUitgezocht(p) ? p : null;
                const { bezig, fout } = zoekstand(p.id);
                const stand = bezig ? 'Wordt uitgezocht' : fout ? 'Uitzoeken mislukt' : u ? null : 'Nog niet uitgezocht';
                return (
                  <tr key={p.id} className={gekozen.has(p.id) ? 'gekozen' : undefined}>
                    <td className="beheer__vink">
                      <label>
                        <input type="checkbox" checked={gekozen.has(p.id)} onChange={() => wissel(p.id)} />
                        <span className="verborgen">{p.naam} kiezen</span>
                      </label>
                    </td>
                    <th scope="row">
                      <Link to={`/locatie/${p.id}`}>{p.naam}</Link>
                      <small>{p.land || 'Hele land'}</small>
                      <span className="beheer__smal beheer__doorregel">Door <DoorKeuze plaats={p} /></span>
                      {u && vergelijk && vergelijk !== 'gemiddeld' && !u.onderzoek.kosten[0].details && (
                        <span className="bezig">Alleen gemiddeld bekend</span>
                      )}
                      {stand && <span className="bezig">{stand}</span>}
                    </th>
                    <td className="beheer__totaal">
                      <strong>{u ? euro(u.totaal) : '–'}</strong>
                      {u && <small className="beheer__smal">{euro(perPersoon(u))} p.p.</small>}
                    </td>
                    <td className="beheer__breed">{u ? euro(perPersoon(u)) : '–'}</td>
                    <td className="beheer__breed">{u ? euro(u.vlucht) : '–'}</td>
                    <td className="beheer__breed">
                      {u ? `${dagenTekst(u.onderzoek.reis.dagen)}, ${aantal(u.onderzoek.reis.personen, 'persoon', 'personen')}` : '–'}
                    </td>
                    <td className="beheer__stemmen">{stemmen[p.id].length}</td>
                    <td className="beheer__breed"><DoorKeuze plaats={p} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <small>Bedragen zijn schattingen voor het hele gezelschap, voor de reisduur waarmee de plaats is uitgezocht.</small>
        </>
      )}
      <BetaalKeuze />
    </Scherm>
  );
}
