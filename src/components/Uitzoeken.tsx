import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { Bereik, Locatie, Onderzoek, Plaats, Reis } from '../data/types';
import { MAX_LANGS } from '../lib/opslag';
import { usePlanner } from '../lib/planner';
import { bereikTekst } from '../lib/tekst';

const UITLEG: Record<Bereik, (p: Plaats) => string> = {
  stad: () => 'Vast verblijf, met uitstapjes in de directe omgeving',
  regio: () => 'Rondreis in de streek, tot een paar uur rijden',
  land: (p) => `Rondreis door ${p.land}, met ${p.naam} op de route. Extra vluchten en vervoer tellen mee in de kosten`,
};
const BEREIKEN: Bereik[] = ['stad', 'regio', 'land'];

/** Verwijderen en (opnieuw) laten uitzoeken van een plaats die het gezin zelf toevoegde. */
export function PlaatsActies({ plaats: p }: { plaats: Plaats | Locatie }) {
  const navigate = useNavigate();
  const { stemmen, verwijder, zoekUit, zoekstand } = usePlanner();
  const { bezig } = zoekstand(p.id);
  const venster = useRef<HTMLDialogElement>(null);
  const kop = useId();
  const onderzoek = 'totaal' in p ? p.onderzoek : undefined;
  const [bereik, setBereik] = useState<Bereik | undefined>(onderzoek?.bereik);
  const [langs, setLangs] = useState(onderzoek?.langs ?? '');
  const rondreis = !p.land || bereik === 'regio' || bereik === 'land';

  const nieuw = useLocation().state?.vraagUitzoeken === true;
  useEffect(() => {
    if (!nieuw) return;
    if (!venster.current?.open) venster.current?.showModal();
    // Niet nog eens vragen bij herladen of teruggaan.
    navigate('.', { replace: true, state: null });
  }, [nieuw, navigate]);

  const weg = () => {
    const n = stemmen[p.id].length;
    if (!window.confirm(`${p.naam} verwijderen${n ? ', met alle stemmen' : ''}?`)) return;
    navigate('/');
    verwijder([p.id]);
  };

  const start = (e: FormEvent) => {
    e.preventDefault();
    const keuze = p.land ? bereik : 'land';
    if (!keuze) return;
    venster.current?.close();
    zoekUit(p.id, keuze, (rondreis && langs.trim()) || undefined);
  };

  return (
    <>
      <button type="button" className="knop" onClick={weg}>Verwijderen</button>
      <button
        type="button"
        className={onderzoek ? 'knop' : 'knop knop--accent'}
        disabled={bezig}
        onClick={() => venster.current?.showModal()}
      >
        {bezig ? 'Bezig met uitzoeken…' : onderzoek ? 'Opnieuw uitzoeken' : 'Laat uitzoeken'}
      </button>
      <dialog ref={venster} className="venster" aria-labelledby={kop}>
        <form className="paneel" onSubmit={start}>
          <h2 id={kop}>Moet Vakantiekiezer activiteiten en kosten voor jullie uitzoeken?</h2>
          {p.land ? (
            <fieldset>
              <legend>Kies wat voor reis het wordt. Het zoeken begint dan meteen.</legend>
              {BEREIKEN.map((b) => (
                <label key={b} className="gebied">
                  <input type="radio" name="bereik" required checked={bereik === b} onChange={() => setBereik(b)} />
                  <span>
                    <strong>{bereikTekst(b, p)}</strong>
                    <small>{UITLEG[b](p)}</small>
                  </span>
                </label>
              ))}
            </fieldset>
          ) : (
            <p>Het zoeken begint meteen, voor een rondreis door {p.naam}.</p>
          )}
          {rondreis && (
            <label className="langs">
              <strong>Waar willen jullie langs?</strong>
              <small>Hoeft niet. Mag ook in een ander land zijn.</small>
              <textarea
                className="veld"
                rows={2}
                maxLength={MAX_LANGS}
                placeholder="Bijvoorbeeld een stad, natuurgebied of buurland"
                value={langs}
                onChange={(e) => setLangs(e.target.value)}
              />
            </label>
          )}
          <div className="knoppen">
            <button type="submit" className="knop knop--accent knop--groei">Uitzoeken</button>
            <button type="button" className="knop" onClick={() => venster.current?.close()}>Niet nu</button>
          </div>
        </form>
      </dialog>
    </>
  );
}

/** Welke reis is uitgezocht. Ontbreekt bij plaatsen die zijn uitgezocht voordat dit werd gevraagd. */
export function Reisplan({ plaats: p, onderzoek: o }: { plaats: Plaats; onderzoek: Onderzoek }) {
  const { routes } = usePlanner();
  if (!o.bereik || !o.reisplan) return null;
  return (
    <section className="stapel-8">
      <h2>{p.land ? bereikTekst(o.bereik, p) : `Rondreis door ${p.naam}`}</h2>
      <p>{o.reisplan}</p>
      {o.langs && <p className="grijs">Jullie wilden langs: {o.langs}</p>}
      {routes.some((r) => r.id === p.id) && <div><Link to={`/routes/${p.id}`} className="knop">Bekijk de route op de kaart</Link></div>}
    </section>
  );
}

const zelfde = (a: Reis, b: Reis) => a.vertrek === b.vertrek && a.dagen === b.dagen && a.personen === b.personen;

/** Hoe het uitzoeken ervoor staat. Zonder `reis` is de plaats nog nooit uitgezocht. */
export function Zoekmelding({ id, reis: toen }: { id: string; reis?: Reis }) {
  const { reis, zoekstand } = usePlanner();
  const { bezig, fout } = zoekstand(id);
  const [kop, tekst] = bezig
    ? ['Vakantiekiezer zoekt deze plaats uit', 'Dit duurt een paar minuten. Je kunt intussen verder kijken; het resultaat komt hier vanzelf te staan.']
    : fout
      ? ['Uitzoeken is niet gelukt', 'Probeer het later opnieuw.']
      : !toen
        ? ['Nog niet uitgezocht', 'Vakantiekiezer kan op internet zoeken naar activiteiten, vluchten en prijzen voor jullie reis. Stemmen kan al wel.']
        : !zelfde(toen, reis)
          ? ['Jullie reis is gewijzigd', 'Deze gegevens horen bij de vorige datum, reisduur of het vorige aantal reizigers. Laat de plaats opnieuw uitzoeken.']
          : [];
  return kop ? (
    <section className="tip" role="status">
      <h2>{kop}</h2>
      <p>{tekst}</p>
    </section>
  ) : null;
}
