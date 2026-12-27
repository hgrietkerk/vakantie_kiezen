import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import type { Bereik, Locatie, Onderzoek, Plaats, Reis } from '../data/types';
import { Link, useNavigate } from '../lib/nav';
import { MAX_LANGS } from '../lib/opslag';
import { usePlanner } from '../lib/planner';
import { planRoute } from '../lib/route';
import { bereikTekst, dagenTekst } from '../lib/tekst';
import { useMobiel } from '../lib/useMobiel';

const UITLEG: Record<Bereik, (p: Plaats) => string> = {
  stad: () => 'Vast verblijf, met uitstapjes in de directe omgeving',
  regio: () => 'Rondreis in de streek, tot een paar uur rijden',
  land: (p) => `Rondreis door ${p.land}, met ${p.naam} op de route. Extra vluchten en vervoer tellen mee in de kosten`,
};
const BEREIKEN: Bereik[] = ['stad', 'regio', 'land'];

/** De route bekijken en een plaats (opnieuw) laten uitzoeken. Verwijderen kan op de beheerpagina. */
export function PlaatsActies({ plaats: p }: { plaats: Plaats | Locatie }) {
  const navigate = useNavigate();
  const { reis, routes, zoekUit, zoekstand } = usePlanner();
  const { bezig } = zoekstand(p.id);
  const venster = useRef<HTMLDialogElement>(null);
  const kop = useId();
  const onderzoek = 'totaal' in p ? p.onderzoek : undefined;
  const route = routes.find((r) => r.id === p.id);
  const [bereik, setBereik] = useState<Bereik | undefined>(onderzoek?.bereik);
  const [langs, setLangs] = useState(onderzoek?.langs ?? '');
  const [wens, setWens] = useState('');
  const [nieuweReis, setNieuweReis] = useState(false);
  const rondreis = !p.land || bereik === 'regio' || bereik === 'land';
  // Is er al een route, dan rekenen we die opnieuw door, met de aanpassingen van het gezin.
  const houdRoute = !!onderzoek && !!route && !nieuweReis;

  const nieuw = useLocation().state?.vraagUitzoeken === true;
  useEffect(() => {
    if (!nieuw) return;
    if (!venster.current?.open) venster.current?.showModal();
    // Niet nog eens vragen bij herladen of teruggaan.
    navigate('.', { replace: true, state: null });
  }, [nieuw, navigate]);

  const start = (e: FormEvent) => {
    e.preventDefault();
    const keuze = !p.land ? 'land' : houdRoute ? (bereik ?? 'land') : bereik;
    if (!keuze) return;
    venster.current?.close();
    zoekUit(p.id, houdRoute ? { bereik: keuze, wens: wens.trim() } : { bereik: keuze, langs: (rondreis && langs.trim()) || undefined });
    setWens('');
  };

  return (
    <>
      {route && <Link to={`/routes/${p.id}`} className="knop">Bekijk de route</Link>}
      <button
        type="button"
        className={onderzoek ? 'knop' : 'knop knop--accent'}
        disabled={bezig}
        onClick={() => {
          setNieuweReis(false);
          setBereik(onderzoek?.bereik);
          venster.current?.showModal();
        }}
      >
        {bezig ? 'Bezig met uitzoeken…' : onderzoek ? 'Zoek opnieuw uit' : 'Laat uitzoeken'}
      </button>
      <dialog ref={venster} className="venster" aria-labelledby={kop}>
        <form className="paneel" onSubmit={start}>
          {houdRoute ? (
            <>
              <h2 id={kop}>Opnieuw vakantie doorrekenen?</h2>
              <div className="stapel-8">
                <p>We houden de reisroute en reismethode aan zoals ingesteld.</p>
                <small>
                  {route.stops.map((s) => s.naam).join(' – ')}
                  {planRoute(route.stops).laatsteDag !== reis.dagen && `. Het aantal nachten passen we aan jullie reis van ${dagenTekst(reis.dagen)} aan.`}
                </small>
              </div>
              <label className="langs">
                <strong>Zijn er zaken die je (aanvullend) zou willen veranderen?</strong>
                <small>Hoeft niet. Je kunt bijvoorbeeld een andere plek toevoegen.</small>
                <textarea
                  className="veld"
                  rows={2}
                  maxLength={MAX_LANGS}
                  placeholder="Bijvoorbeeld: ook twee nachten aan zee"
                  value={wens}
                  onChange={(e) => setWens(e.target.value)}
                />
              </label>
            </>
          ) : (
            <>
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
              {route && <small>Jullie krijgen een nieuwe route. De route van nu vervalt.</small>}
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
            </>
          )}
          <div className="knoppen">
            <button type="submit" className="knop knop--accent knop--groei">{houdRoute ? 'Doorrekenen' : 'Uitzoeken'}</button>
            <button type="button" className="knop" onClick={() => venster.current?.close()}>Niet nu</button>
          </div>
          {houdRoute && (
            <div><button type="button" className="tekstknop" onClick={() => setNieuweReis(true)}>Liever een heel nieuwe route laten uitzoeken</button></div>
          )}
        </form>
      </dialog>
    </>
  );
}

/** Welke reis is uitgezocht. Ontbreekt bij plaatsen die zijn uitgezocht voordat dit werd gevraagd. */
export function Reisplan({ plaats: p, onderzoek: o }: { plaats: Plaats; onderzoek: Onderzoek }) {
  const mobiel = useMobiel();
  const { routes } = usePlanner();
  if (!o.bereik || !o.reisplan) return null;
  return (
    <section className="stapel-8">
      <h2>{p.land ? bereikTekst(o.bereik, p) : `Rondreis door ${p.naam}`}</h2>
      <p>{o.reisplan}</p>
      {o.langs && <p className="grijs">Jullie wilden langs: {o.langs}</p>}
      {o.wens && <p className="grijs">Jullie wilden veranderen: {o.wens}</p>}
      {/* Op de telefoon staan de knoppen helemaal onderaan. */}
      {mobiel && routes.some((r) => r.id === p.id) && <div><Link to={`/routes/${p.id}`} className="knop">Bekijk de route</Link></div>}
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
          ? ['Jullie reis is gewijzigd', 'Deze gegevens horen bij de vorige datum, reisduur of het vorige aantal reizigers. Kies “Zoek opnieuw uit” voor nieuwe gegevens.']
          : [];
  return kop ? (
    <section className="tip" role="status">
      <h2>{kop}</h2>
      <p>{tekst}</p>
    </section>
  ) : null;
}
