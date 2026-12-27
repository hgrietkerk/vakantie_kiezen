import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlgemeneKop, useTitel } from '../components/Pagina';
import { Teller } from '../components/Teller';
import { api } from '../lib/api';
import { useGezin } from '../lib/gezin';
import { actief, MAX_GEZINNEN, type GezinRegel, type GezinsWijziging } from '../lib/gezinnen';
import { codeTekst } from '../lib/tekst';

type Doe = (w: GezinsWijziging) => Promise<void>;

function GezinBlok({ gezin: g, doe, bezig }: { gezin: GezinRegel; doe: Doe; bezig: boolean }) {
  const [max, setMax] = useState(g.max);
  const nieuweCode = () => {
    const vraag = g.code
      ? `Een nieuwe code maken voor ${g.naam}? De oude code werkt dan niet meer. Iedereen van dit gezin moet de nieuwe code invullen.`
      : `Een code maken voor ${g.naam}? Daarna moet iedereen van jullie gezin die code één keer per apparaat invullen. Op dit apparaat gebeurt dat vanzelf.`;
    if (window.confirm(vraag)) void doe({ soort: 'gezinCode', id: g.id });
  };
  const verwijder = () => {
    const wat = g.vakanties.length ? `, met de vakanties ${g.vakanties.join(', ')} en alles daarin` : '';
    if (window.confirm(`${g.naam} verwijderen${wat}? Dit kan niet ongedaan worden gemaakt.`)) void doe({ soort: 'gezinWeg', id: g.id });
  };
  return (
    <section className="blok stapel-14">
      <div className="stapel-2">
        <h2 className="kop-20">{g.naam}{g.hoofdgezin && ' (jullie)'}</h2>
        <small>{actief(g).map((l) => l.naam).filter(Boolean).join(', ') || 'Nog geen namen ingevuld'}</small>
        <small>{g.vakanties.length ? g.vakanties.join(', ') : 'Nog geen vakanties'}</small>
      </div>
      <div className="tussen">
        <span>{g.code ? <>Gezinscode: <strong className="code">{codeTekst(g.code)}</strong></> : 'Nog geen gezinscode'}</span>
        <button type="button" className={g.code ? 'knop' : 'knop knop--accent'} disabled={bezig} onClick={nieuweCode}>{g.code ? 'Nieuwe code' : 'Maak een code'}</button>
      </div>
      {!g.hoofdgezin && (
        <>
          <div className="stapel-8">
            <strong>Maximaal uitzoeken per maand</strong>
            <div className="tussen">
              <Teller waarde={max} min={0} max={100} tekst={`${max} keer`} minderLabel={`Minder voor ${g.naam}`} meerLabel={`Meer voor ${g.naam}`} zet={setMax} />
              {max !== g.max && <button type="button" className="knop knop--accent" disabled={bezig} onClick={() => void doe({ soort: 'gezinMax', id: g.id, max })}>Opslaan</button>}
            </div>
            <small>Deze maand {g.gebruikt ?? 0} keer gebruikt.</small>
          </div>
          <div><button type="button" className="tekstknop" disabled={bezig} onClick={verwijder}>Gezin verwijderen</button></div>
        </>
      )}
    </section>
  );
}

/** Voor de overkoepelende beheerder: wie er meedoen, met welke code en hoeveel ze mogen uitzoeken. */
export function Gezinnen() {
  useTitel('Gezinnen beheren');
  const { ik, bewaar } = useGezin();
  const [gezinnen, setGezinnen] = useState<GezinRegel[] | null>(null);
  const [naam, setNaam] = useState('');
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState(false);

  const laad = useCallback(async () => {
    const antwoord = await api('/api/gezin?gezinnen', { lid: ik });
    if (!antwoord.ok) throw new Error(`Ophalen mislukt (${antwoord.status})`);
    setGezinnen(await antwoord.json());
  }, [ik]);
  const probeer = useCallback(async (wat: () => Promise<void>) => {
    setBezig(true);
    setFout(false);
    try {
      await wat();
    } catch (e) {
      console.error(e);
      setFout(true);
    }
    setBezig(false);
  }, []);
  useEffect(() => {
    void probeer(laad);
  }, [probeer, laad]);

  const doe: Doe = (w) =>
    probeer(async () => {
      await bewaar(w);
      if (w.soort === 'gezinNieuw') setNaam('');
      await laad();
    });
  const voegToe = (e: FormEvent) => {
    e.preventDefault();
    if (naam.trim() && !bezig) void doe({ soort: 'gezinNieuw', naam });
  };
  const eigenCode = !!gezinnen?.find((g) => g.hoofdgezin)?.code;

  return (
    <div className="pagina">
      <AlgemeneKop />
      <main className="inhoud smal">
        <div className="stapel-4">
          <Link to="/" className="terug">Terug naar de vakanties</Link>
          <h1 className="titel">Gezinnen beheren</h1>
          <span className="grijs">Elk gezin ziet alleen de eigen vakanties. Het uitzoeken voor alle gezinnen betalen jullie.</span>
        </div>
        {!gezinnen && !fout && <p>Laden…</p>}
        {fout && (
          <p role="alert">
            Dit lukt nu niet. <button type="button" className="tekstknop" onClick={() => void probeer(laad)}>Probeer het opnieuw</button>
          </p>
        )}
        {gezinnen?.map((g) => <GezinBlok key={`${g.id}-${g.max}`} gezin={g} doe={doe} bezig={bezig} />)}
        {gezinnen && gezinnen.length < MAX_GEZINNEN && (
          <form className="blok stapel-14" onSubmit={voegToe}>
            <h2 className="kop-20">Gezin toevoegen</h2>
            {eigenCode ? (
              <>
                <label className="stapel-8">
                  <span>Naam van het gezin</span>
                  <input className="veld" type="text" autoComplete="off" maxLength={40} required value={naam} onChange={(e) => setNaam(e.target.value)} />
                </label>
                <small>Geef daarna het wachtwoord van de site en de gezinscode door. De deelnemers vult het gezin zelf in.</small>
                <div><button type="submit" className="knop knop--accent" disabled={bezig}>Gezin toevoegen</button></div>
              </>
            ) : (
              <p>Maak eerst een code voor jullie eigen gezin. Anders kan een ander gezin bij jullie vakanties.</p>
            )}
          </form>
        )}
      </main>
    </div>
  );
}
