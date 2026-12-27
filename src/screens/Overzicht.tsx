import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { AlgemeneKop, useTitel } from '../components/Pagina';
import { laatsteVakantie } from '../lib/begin';
import { gebiedTekst } from '../lib/gebied';
import { useGezin } from '../lib/gezin';
import { MAX_VAKANTIES, type Overzicht as Gegevens } from '../lib/gezinnen';
import { aantal, datum, duurTekst } from '../lib/tekst';

function VakantieKaart({ vakantie: v }: { vakantie: Gegevens['vakanties'][number] }) {
  const { beheerder, bewaar } = useGezin();
  const [stand, setStand] = useState<'rust' | 'bezig' | 'fout'>('rust');
  const verwijder = async () => {
    if (!window.confirm(`${v.naam} verwijderen, met ${aantal(v.plaatsen, 'plaats', 'plaatsen')} en alle stemmen, kosten en routes? Dit kan niet ongedaan worden gemaakt.`)) return;
    setStand('bezig');
    try {
      await bewaar({ soort: 'vakantieWeg', id: v.id });
    } catch (e) {
      console.error(e);
      setStand('fout');
    }
  };
  return (
    <article className="kaartje">
      <Link to={`/v/${v.id}`} className="kaartje__link">
        <span className="stapel-2">
          <strong className="kaartje__naam">{v.naam}</strong>
          <small>{datum(v.reis.vertrek, 0, { day: 'numeric', month: 'long', year: 'numeric' })}, {duurTekst(v.reis.dagen)}</small>
          <small>{aantal(v.reis.personen, 'reiziger', 'reizigers')}, {v.plaatsen ? aantal(v.plaatsen, 'plaats', 'plaatsen') : 'nog geen plaatsen'}</small>
          <small>{gebiedTekst(v.gebied)}</small>
        </span>
      </Link>
      <div className="kaartje__onder">
        <Link to={`/v/${v.id}/instellingen`} className="tekstlink">Wijzig</Link>
        {beheerder && (
          <button type="button" className="tekstknop" disabled={stand === 'bezig'} aria-label={`${v.naam} verwijderen`} onClick={verwijder}>
            {stand === 'bezig' ? 'Verwijderen…' : 'Verwijder'}
          </button>
        )}
      </div>
      {stand === 'fout' && <span role="alert" className="bezig">Verwijderen lukt nu niet.</span>}
    </article>
  );
}

/** Alle vakanties van het gezin. */
export function Overzicht() {
  useTitel('Onze vakanties');
  const { state } = useLocation();
  const { vakanties, gezin, hoofdbeheerder, ververs } = useGezin();
  useEffect(() => {
    void ververs();
  }, [ververs]);

  // Bij binnenkomst meteen door naar de kaart; zie beginOpKaart.
  if (state?.begin) {
    const vakantie = vakanties.find((v) => v.id === laatsteVakantie()) ?? (vakanties.length === 1 ? vakanties[0] : undefined);
    if (vakantie) return <Navigate to={`/v/${vakantie.id}`} replace />;
  }

  return (
    <div className="pagina">
      <AlgemeneKop />
      <main className="inhoud">
        <div className="tussen tussen--onder">
          <div className="stapel-4">
            <h1 className="titel">Onze vakanties</h1>
            <span className="grijs">{vakanties.length ? 'Kies een vakantie om plaatsen te zoeken, te stemmen en routes te maken.' : 'Nog geen vakanties. Maak de eerste aan.'}</span>
          </div>
          {vakanties.length < MAX_VAKANTIES && <Link to="/nieuw" className="knop knop--accent">Nieuwe vakantie</Link>}
        </div>
        {vakanties.length > 0 && <div className="kaartjes kaartjes--vast">{vakanties.map((v) => <VakantieKaart key={v.id} vakantie={v} />)}</div>}
        <section className="blok tussen">
          <div className="stapel-2">
            <h2 className="kop-20">{gezin.naam}</h2>
            <small>Namen, deelnemers en gezinscode</small>
          </div>
          <div className="knoppen">
            <Link to="/gezin" className="knop">Gezin aanpassen</Link>
            {hoofdbeheerder && <Link to="/gezinnen" className="knop">Gezinnen beheren</Link>}
          </div>
        </section>
      </main>
    </div>
  );
}
