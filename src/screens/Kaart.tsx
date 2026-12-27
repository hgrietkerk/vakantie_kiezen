import { useState } from 'react';
import { Keuze } from '../components/Keuze';
import { Pagina } from '../components/Pagina';
import { PlaatsPaneel } from '../components/PlaatsPaneel';
import { StemKnop } from '../components/StemKnop';
import { KaartVak } from '../components/KaartVak';
import { Zoeken } from '../components/Zoeken';
import type { Locatie, Plaats } from '../data/types';
import { Link } from '../lib/nav';
import { initiaal, usePlanner } from '../lib/planner';
import { aantal, euro, reisTekst } from '../lib/tekst';
import { usePlaatsKiezen } from '../lib/usePlaatsKiezen';

function Kaartje({ plaats: p }: { plaats: Plaats | Locatie }) {
  const { stemmen, naam, zoekstand } = usePlanner();
  const bekend = 'totaal' in p;
  return (
    <article className="kaartje">
      <Link to={`/locatie/${p.id}`} className="kaartje__link">
        <span className="stapel-2">
          <strong className="kaartje__naam">{p.naam}</strong>
          <small>{bekend ? `${reisTekst(p.onderzoek.heenreis)} ${euro(p.vlucht)} p.p.` : p.land || 'Hele land'}</small>
          <small>Toegevoegd door {naam(p.door)}</small>
        </span>
        {bekend ? <strong className="kaartje__prijs">{euro(p.totaal)}</strong> : <span className="bezig">{zoekstand(p.id).bezig ? 'Wordt uitgezocht' : 'Nog niet uitgezocht'}</span>}
      </Link>
      <div className="kaartje__onder">
        <div className="stemmers">{stemmen[p.id].map((g) => <span key={g} title={naam(g)}>{initiaal(naam(g))}</span>)}</div>
        <StemKnop id={p.id} />
      </div>
    </article>
  );
}

export function Kaart() {
  const { vakantie, stemmen, plaatsen } = usePlanner();
  const { stand, plek, volg, klik, kies, sluit } = usePlaatsKiezen(vakantie.gebied);
  const [sorteer, setSorteer] = useState<'prijs' | 'stem'>('prijs');

  // Plaatsen zonder prijs staan achteraan.
  const prijs = (p: Plaats | Locatie) => ('totaal' in p ? p.totaal : Number.MAX_SAFE_INTEGER);
  const locaties = [...plaatsen].sort(
    (a, b) => (sorteer === 'stem' ? stemmen[b.id].length - stemmen[a.id].length : 0) || prijs(a) - prijs(b),
  );

  return (
    <Pagina titel="Kaart met mogelijke vakanties" tab="kaart" vol>
      <h1 className="verborgen">Kaart met mogelijke vakanties</h1>
      <div className="wereld">
        <KaartVak plek={plek} volg={volg} opKlik={klik} />
        <div className="wereld__zij">
          <Zoeken gebied={vakantie.gebied} kies={kies} begin={sluit} />
          <PlaatsPaneel stand={stand} sluit={sluit} />
        </div>
      </div>
      <section className="locaties">
        <div className="tussen">
          <div className="stapel">
            <h2>{locaties.length ? `Onze ${aantal(locaties.length, 'locatie', 'locaties')}` : 'Nog geen locaties'}</h2>
            <small>{locaties.length ? 'Bedragen zijn schattingen voor het hele gezelschap.' : 'Zoek een plaats of klik op de kaart om er een toe te voegen.'}</small>
          </div>
          {locaties.length > 1 && (
            <Keuze
              variant="sorteer"
              opties={[
                { waarde: 'prijs', label: 'Goedkoopste eerst' },
                { waarde: 'stem', label: 'Meeste stemmen eerst' },
              ]}
              waarde={sorteer}
              kies={setSorteer}
            />
          )}
        </div>
        <div className="kaartjes">
          {locaties.map((p) => <Kaartje key={p.id} plaats={p} />)}
        </div>
      </section>
    </Pagina>
  );
}
