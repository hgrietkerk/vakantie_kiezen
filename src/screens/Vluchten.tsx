import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Pagina } from '../components/Pagina';
import { VERTREKDAGEN, VLUCHTEN } from '../data/voorbeeld';
import { vindLocatie } from '../lib/planner';
import { euro } from '../lib/tekst';

export function Vluchten() {
  const { id } = useParams();
  const locatie = vindLocatie(id);
  const [dag, setDag] = useState('ma 12 juli');
  if (!locatie?.onderzoek) return <Navigate to={locatie ? `/locatie/${id}` : '/'} replace />;
  const titel = `Vluchten naar ${locatie.onderzoek.bestemming}`;

  return (
    <Pagina titel={titel} tab="kaart" className="inhoud--ruim">
      <div className="stapel-4" id="vlucht">
        <Link to={`/locatie/${id}`} className="terug">Terug naar {locatie.naam}</Link>
        <h1 className="titel">{titel}</h1>
        <span className="grijs">
          Retour vanaf Amsterdam, 3 weken. Direct, of 1 overstap van maximaal 3 uur. Voorbeeldbedragen.
        </span>
      </div>
      <section className="stapel-12">
        <h2 className="kop-20">Laagste prijs per vertrekdag</h2>
        <div className="vertrekdagen">
          {VERTREKDAGEN.map((v) => (
            <button key={v.dag} type="button" aria-pressed={v.dag === dag} onClick={() => setDag(v.dag)}>
              <span>{v.dag}{v.gepland && ' (gepland)'}</span>
              <strong>{euro(v.prijs)}</strong>
            </button>
          ))}
        </div>
      </section>
      <div className="kolommen">
        <section className="hoofd stapel-16">
          <h2 className="kop-20">Gevonden vluchten</h2>
          <div className="scroll-x">
            <table className="tabel vluchten">
              <thead>
                <tr>
                  {['Prijs p.p.', 'Vertrek', 'Overstap', 'Reistijd', 'Gevonden door', 'Voorwaarden', 'Vlucht'].map((k) => (
                    <th key={k} scope="col">{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {VLUCHTEN.map((v) => (
                  <tr key={v.prijs} className={v.voldoet ? undefined : 'afgekeurd'}>
                    <th scope="row">{euro(v.prijs)}</th>
                    <td>{v.vertrek}</td>
                    <td>{v.overstap}</td>
                    <td>{v.reistijd}</td>
                    <td>{v.door}</td>
                    <td className="oordeel">{v.oordeel}</td>
                    <td><a href="#vlucht" aria-label={`Bekijk vlucht van ${euro(v.prijs)}`}>Bekijk</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="zij zij--380 blok stapel-16">
          <h2 className="kop-20">Zelf iets gevonden?</h2>
          <div className="stapel-8">
            <label htmlFor="link">Plak de link naar de vlucht</label>
            <input id="link" type="url" className="veld" placeholder="https://" />
          </div>
          <button type="button" className="knop knop--accent">Laat Claude de link nakijken</button>
          <div className="controle">
            <strong>Klopt dit?</strong>
            <span>€ 945 p.p., za 10 juli, direct, 11 u 30</span>
            <small>Voldoet aan jullie voorwaarden. € 55 p.p. duurder dan de goedkoopste.</small>
            <div className="knoppen">
              <button type="button" className="knop">Klopt, voeg toe</button>
              <button type="button" className="knop">Zelf aanpassen</button>
            </div>
          </div>
        </section>
      </div>
    </Pagina>
  );
}
