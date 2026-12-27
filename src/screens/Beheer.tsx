import { useState, type ReactNode } from 'react';
import { Link as LinkBuiten } from 'react-router-dom';
import { Keuze } from '../components/Keuze';
import { NAAM } from '../components/KostenKnop';
import { NaamWijzigen } from '../components/NaamWijzigen';
import { MobielScherm, Pagina } from '../components/Pagina';
import type { Locatie, Plaats } from '../data/types';
import { useGezin } from '../lib/gezin';
import { Link } from '../lib/nav';
import { usePlanner } from '../lib/planner';
import { telLocaties } from '../lib/route';
import { aantal, duurTekst, euro } from '../lib/tekst';
import { useMobiel } from '../lib/useMobiel';

type Kolom = 'naam' | 'totaal' | 'stemmen';

const isUitgezocht = (p: Plaats | Locatie): p is Locatie => 'totaal' in p;
const berekendVoor = ({ onderzoek: { reis } }: Locatie) => `${duurTekst(reis.dagen)}, ${aantal(reis.personen, 'persoon', 'personen')}`;
const gemiddeldTekst = (n: number) => n.toLocaleString('nl-NL', { maximumFractionDigits: 1 });
/** Wat het vaakst voorkomt. */
const meeste = (lijst: string[]) => {
  const keer = (t: string) => lijst.filter((x) => x === t).length;
  return lijst.reduce((a, b) => (keer(b) > keer(a) ? b : a), lijst[0]);
};
const perPersoon = (p: Locatie) => Math.round(p.totaal / p.onderzoek.reis.personen);

/** Het prijsniveau voor alle plaatsen, met ruimte voor een knop ernaast. */
function PrijsKeuze({ children }: { children: ReactNode }) {
  const { vergelijk, zetVergelijk } = usePlanner();
  return (
    <section className="stapel-8">
      <h2 className="kop-20">Toon totale kosten bij</h2>
      <div className="tussen">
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
        {children}
      </div>
      <small>
        {vergelijk
          ? `Heenreis, overnachten, vervoer en eten staan voor elke plaats op ${NAAM[vergelijk]}, in de hele app en voor het hele gezin. Jullie keuzes per plaats blijven bewaard.`
          : 'Elke plaats telt met wat jullie daar zelf kozen. Is er niets gekozen, dan is dat gemiddeld.'}
      </small>
    </section>
  );
}

/** Hoeveel er uitgezocht mag worden; het eerste gezin regelt dat in het beheer van de app. */
function UitzoekRegel() {
  const { hoofdgezin, hoofdbeheerder, gezin, gebruikt = 0 } = useGezin();
  if (hoofdgezin) return hoofdbeheerder && <div><LinkBuiten to="/app-beheer" className="tekstlink">App beheren: uitzoeken, limieten en gezinnen</LinkBuiten></div>;
  return (
    <section className="stapel-8">
      <h2 className="kop-20">Plaatsen uitzoeken</h2>
      <small>Jullie kunnen maximaal {gezin.max} keer per maand een plaats laten uitzoeken. Deze maand: {gebruikt} keer.</small>
    </section>
  );
}

/** Wie de plaats heeft toegevoegd, om te corrigeren als iemand op een ander apparaat zat. */
function DoorKeuze({ plaats: p }: { plaats: Plaats }) {
  const { naam, wijzigPlaats } = usePlanner();
  const { gezin, leden } = useGezin();
  // Wie niet meer meedoet, blijft staan bij wat die eerder toevoegde.
  const opties = gezin.leden.filter((l) => l.id === p.door || leden.includes(l));
  return (
    <label>
      <span className="verborgen">{p.naam} toegevoegd door</span>
      <select className="beheer__door" value={p.door} onChange={(e) => wijzigPlaats(p.id, { door: e.target.value })}>
        {opties.map(({ id }) => <option key={id} value={id}>{naam(id)}</option>)}
      </select>
    </label>
  );
}

function Scherm({ children }: { children: ReactNode }) {
  return useMobiel() ? (
    <MobielScherm titel="Overzicht reisdoelen" tab="beheer"><div className="inhoud m-beheer">{children}</div></MobielScherm>
  ) : (
    <Pagina titel="Overzicht reisdoelen" tab="beheer">{children}</Pagina>
  );
}

/** Alle plaatsen met hun kosten, om te vergelijken en op te ruimen. */
export function Beheer() {
  const { beheerder: magWeg } = useGezin();
  const { plaatsen, routes, stemmen, zoekstand, verwijder, vergelijk } = usePlanner();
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

  const basis = meeste(plaatsen.filter(isUitgezocht).map(berekendVoor));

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
        <h1 className="titel">Overzicht reisdoelen</h1>
        <span className="grijs">
          {plaatsen.length ? 'Alle gekozen plaatsen. Klik op een plaats voor alle details.' : 'Nog geen plaatsen. Voeg er een toe op de kaart.'}
        </span>
      </div>
      {plaatsen.length > 0 && (
        <>
          <PrijsKeuze>
            {magWeg && (
              <button type="button" className="knop knop--accent" disabled={!weg.length} onClick={verwijderGekozen}>
                {weg.length ? `Verwijder ${aantal(weg.length, 'plaats', 'plaatsen')}` : 'Verwijderen'}
              </button>
            )}
          </PrijsKeuze>
          {basis && <span>Berekend voor <strong>{basis}</strong></span>}
          <table className="tabel beheer">
            <thead>
              <tr>
                {magWeg && (
                  <th scope="col" className="beheer__vink">
                    <label>
                      <input type="checkbox" checked={alles} onChange={() => setGekozen(new Set(alles ? [] : plaatsen.map((p) => p.id)))} />
                      <span className="verborgen">Alles kiezen</span>
                    </label>
                  </th>
                )}
                {kop('naam', 'Plaats')}
                {kop('totaal', 'Totaal')}
                <th scope="col" className="beheer__breed">Per persoon</th>
                <th scope="col" className="beheer__breed">Heenreis p.p.</th>
                <th scope="col" className="beheer__breed">Locaties (nachten per locatie)</th>
                {kop('stemmen', 'Stemmen')}
                <th scope="col" className="beheer__breed">Toegevoegd door</th>
              </tr>
            </thead>
            <tbody>
              {lijst.map((p) => {
                const u = isUitgezocht(p) ? p : null;
                const route = routes.find((r) => r.id === p.id);
                const { locaties, gemiddeld } = telLocaties(route?.stops ?? []);
                const { bezig, fout } = zoekstand(p.id);
                const stand = bezig ? 'Wordt uitgezocht' : fout ? 'Uitzoeken mislukt' : u ? null : 'Nog niet uitgezocht';
                return (
                  <tr key={p.id} className={gekozen.has(p.id) ? 'gekozen' : undefined}>
                    {magWeg && (
                      <td className="beheer__vink">
                        <label>
                          <input type="checkbox" checked={gekozen.has(p.id)} onChange={() => wissel(p.id)} />
                          <span className="verborgen">{p.naam} kiezen</span>
                        </label>
                      </td>
                    )}
                    <th scope="row">
                      <div className="beheer__naamregel"><Link to={`/locatie/${p.id}`}>{p.naam}</Link><NaamWijzigen plaats={p} /></div>
                      <small>{p.land || 'Hele land'}</small>
                      {locaties > 0 && (
                        <small className="beheer__smal">{aantal(locaties, 'locatie', 'locaties')} (gem. {gemiddeldTekst(gemiddeld)} {gemiddeld === 1 ? 'nacht' : 'nachten'})</small>
                      )}
                      <span className="beheer__smal beheer__doorregel">Door <DoorKeuze plaats={p} /></span>
                      {u && berekendVoor(u) !== basis && <small>Berekend voor {berekendVoor(u)}</small>}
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
                    <td className="beheer__breed">{locaties ? `${locaties} (gem. ${gemiddeldTekst(gemiddeld)})` : '–'}</td>
                    <td className="beheer__stemmen">{stemmen[p.id].length}</td>
                    <td className="beheer__breed"><DoorKeuze plaats={p} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <small>Bedragen zijn schattingen voor het hele gezelschap.</small>
        </>
      )}
      <UitzoekRegel />
    </Scherm>
  );
}
