import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Keuze } from '../components/Keuze';
import { Pagina } from '../components/Pagina';
import { PlaatsPaneel, type Paneel } from '../components/PlaatsPaneel';
import { StemKnop } from '../components/StemKnop';
import { Wereldkaart } from '../components/Wereldkaart';
import type { Locatie } from '../data/types';
import { NIEUW_ID } from '../data/voorbeeld';
import { initiaal, KAARTLOCATIES, usePlanner, vindLocatie } from '../lib/planner';
import { euro } from '../lib/tekst';

function Gegevens({ locatie: l }: { locatie: Locatie }) {
  const { toegevoegdDoor } = usePlanner();
  return (
    <span className="stapel-2">
      <strong className="kaartje__naam">{l.naam}</strong>
      <small>Vlucht {euro(l.vlucht)} p.p.</small>
      <small>Toegevoegd door {toegevoegdDoor(l)}</small>
    </span>
  );
}

function Kaartje({ locatie: l }: { locatie: Locatie }) {
  const { stemmen, naam } = usePlanner();
  return (
    <article className="kaartje">
      <Link to={`/locatie/${l.id}`} className="kaartje__link">
        <Gegevens locatie={l} />
        <strong className="kaartje__prijs">{euro(l.totaal)}</strong>
      </Link>
      <div className="kaartje__onder">
        <div className="stemmers">{stemmen[l.id].map((g) => <span key={g} title={naam(g)}>{initiaal(naam(g))}</span>)}</div>
        <StemKnop id={l.id} />
      </div>
    </article>
  );
}

export function Kaart({ paneel }: { paneel?: Paneel }) {
  const { stemmen, bezig } = usePlanner();
  const [sorteer, setSorteer] = useState<'prijs' | 'stem'>('prijs');
  const nieuw = vindLocatie(NIEUW_ID)!;
  const toonNieuw = bezig || paneel === 'uitzoeken';

  const locaties = [...KAARTLOCATIES].sort(
    (a, b) =>
      (sorteer === 'stem' ? stemmen[b.id].length - stemmen[a.id].length : 0) || a.totaal - b.totaal,
  );

  return (
    <Pagina titel="Kaart met mogelijke vakanties" tab="kaart" vol>
      <h1 className="verborgen">Kaart met mogelijke vakanties</h1>
      <Wereldkaart>{paneel && <PlaatsPaneel soort={paneel} />}</Wereldkaart>
      <section className="locaties">
        <div className="tussen">
          <div className="stapel">
            <h2>Onze {locaties.length + (toonNieuw ? 1 : 0)} locaties</h2>
            <small>Totaal voor 4 personen, 3 weken. Voorbeeldbedragen.</small>
          </div>
          <Keuze
            variant="sorteer"
            opties={[
              { waarde: 'prijs', label: 'Goedkoopste eerst' },
              { waarde: 'stem', label: 'Meeste stemmen eerst' },
            ]}
            waarde={sorteer}
            kies={setSorteer}
          />
        </div>
        <div className={toonNieuw ? 'kaartjes kaartjes--smal' : 'kaartjes'}>
          {locaties.map((l) => <Kaartje key={l.id} locatie={l} />)}
          {toonNieuw && (
            <Link to={`/locatie/${nieuw.id}`} className="kaartje kaartje--bezig">
              <Gegevens locatie={nieuw} />
              <span className="bezig">Bezig</span>
            </Link>
          )}
        </div>
      </section>
    </Pagina>
  );
}
