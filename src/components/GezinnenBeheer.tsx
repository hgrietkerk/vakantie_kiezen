import { useState, type FormEvent } from 'react';
import { Teller } from './Teller';
import { actief, MAX_GEZINNEN, type GezinRegel, type GezinsWijziging } from '../lib/gezinnen';
import { codeTekst } from '../lib/tekst';

type Doe = (w: GezinsWijziging) => Promise<boolean>;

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
        <h3>{g.naam}{g.hoofdgezin && ' (jullie)'}</h3>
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

/** Wie er meedoen, met welke code en hoeveel ze mogen uitzoeken. */
export function GezinnenBeheer({ gezinnen, doe, bezig }: { gezinnen: GezinRegel[]; doe: Doe; bezig: boolean }) {
  const [naam, setNaam] = useState('');
  const voegToe = async (e: FormEvent) => {
    e.preventDefault();
    if (naam.trim() && !bezig && (await doe({ soort: 'gezinNieuw', naam }))) setNaam('');
  };
  const eigenCode = !!gezinnen.find((g) => g.hoofdgezin)?.code;
  return (
    <section className="stapel-14">
      <div className="stapel-2">
        <h2>Gezinnen</h2>
        <small>Elk gezin ziet alleen de eigen vakanties. Het uitzoeken voor alle gezinnen betalen jullie.</small>
      </div>
      {gezinnen.map((g) => <GezinBlok key={`${g.id}-${g.max}`} gezin={g} doe={doe} bezig={bezig} />)}
      {gezinnen.length < MAX_GEZINNEN && (
        <form className="blok stapel-14" onSubmit={voegToe}>
          <h3>Gezin toevoegen</h3>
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
    </section>
  );
}
