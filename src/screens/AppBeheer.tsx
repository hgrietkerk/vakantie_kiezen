import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { GezinnenBeheer } from '../components/GezinnenBeheer';
import { AlgemeneKop, useTitel } from '../components/Pagina';
import { UitzoekBeheer } from '../components/UitzoekBeheer';
import { api, bewaarBeheerbewijs } from '../lib/api';
import { isPin, type AppAntwoord, type AppWijziging } from '../lib/appbeheer';
import { useGezin } from '../lib/gezin';

type Uitkomst = 'ok' | 'fout' | 'dicht' | 'storing';
const MELDING: Record<Exclude<Uitkomst, 'ok'>, string> = {
  fout: 'De pincode klopt niet.',
  dicht: 'Te vaak een verkeerde pincode. Probeer het over een kwartier opnieuw.',
  storing: 'Dit lukt nu niet. Probeer het opnieuw.',
};

function PinVeld({ label, waarde, zet, nieuw }: { label: string; waarde: string; zet: (w: string) => void; nieuw?: boolean }) {
  return (
    <label className="stapel-8">
      <span>{label}</span>
      <input
        className="veld veld--pin"
        type="password"
        inputMode="numeric"
        autoComplete={nieuw ? 'new-password' : 'current-password'}
        pattern="[0-9]{6}"
        title="6 cijfers"
        maxLength={6}
        required
        value={waarde}
        onChange={(e) => zet(e.target.value.replace(/\D/g, ''))}
      />
    </label>
  );
}

/** Aanmelden, de eerste pincode kiezen of een andere instellen. */
function PinFormulier({ soort, naam, verstuur, klaar }: {
  soort: 'pinNieuw' | 'aanmelden' | 'pinWijzig';
  naam: string;
  verstuur: (w: AppWijziging) => Promise<Uitkomst>;
  klaar: () => void;
}) {
  const [pin, setPin] = useState('');
  const [nieuw, setNieuw] = useState('');
  const [nogmaals, setNogmaals] = useState('');
  const [bezig, setBezig] = useState(false);
  const [melding, setMelding] = useState('');
  const kiest = soort !== 'aanmelden';

  const stuur = async (e: FormEvent) => {
    e.preventDefault();
    if (bezig || !isPin(kiest ? nieuw : pin)) return;
    if (kiest && nieuw !== nogmaals) {
      setMelding('De twee nieuwe pincodes zijn niet gelijk.');
      return;
    }
    setBezig(true);
    setMelding('');
    const uit = await verstuur(soort === 'pinNieuw' ? { soort, pin: nieuw } : soort === 'aanmelden' ? { soort, pin } : { soort, pin, nieuw });
    setBezig(false);
    if (uit === 'ok') return klaar();
    setPin('');
    setMelding(MELDING[uit]);
  };

  return (
    <form className="blok stapel-14" onSubmit={stuur}>
      <h2 className="kop-20">{{ pinNieuw: 'Kies een pincode', aanmelden: 'Aanmelden', pinWijzig: 'Pincode wijzigen' }[soort]}</h2>
      {soort !== 'pinWijzig' && (
        <label className="stapel-8">
          <span>Gebruikersnaam</span>
          <input className="veld" type="text" autoComplete="username" readOnly value={naam} />
        </label>
      )}
      {soort !== 'pinNieuw' && <PinVeld label={soort === 'aanmelden' ? 'Pincode' : 'Huidige pincode'} waarde={pin} zet={setPin} />}
      {kiest && (
        <>
          <PinVeld label="Nieuwe pincode (6 cijfers)" waarde={nieuw} zet={setNieuw} nieuw />
          <PinVeld label="Nieuwe pincode nog een keer" waarde={nogmaals} zet={setNogmaals} nieuw />
        </>
      )}
      <p role="alert" className={melding ? undefined : 'verborgen'}>{melding}</p>
      <div className="knoppen">
        <button type="submit" className="knop knop--accent" disabled={bezig}>{soort === 'aanmelden' ? 'Aanmelden' : 'Pincode opslaan'}</button>
        {soort === 'pinWijzig' && <button type="button" className="knop" onClick={klaar}>Annuleren</button>}
      </div>
    </form>
  );
}

/** Het beheer van de app zelf, achter een pincode: het uitzoeken, de limieten en de gezinnen. */
export function AppBeheer() {
  useTitel('App beheren');
  const { ik, bewaar } = useGezin();
  const [antwoord, setAntwoord] = useState<AppAntwoord | null>(null);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState(false);
  const [wijzigPin, setWijzigPin] = useState(false);

  const laad = useCallback(async () => {
    try {
      const r = await api('/api/appbeheer');
      if (!r.ok) throw new Error(`Ophalen mislukt (${r.status})`);
      setAntwoord(await r.json());
      return true;
    } catch (e) {
      console.error(e);
      setFout(true);
      return false;
    }
  }, []);
  useEffect(() => {
    void laad();
  }, [laad]);

  /** Voert iets uit en haalt daarna op wat er echt is vastgelegd; is de aanmelding verlopen, dan volgt de pincode. */
  const probeer = async (wat: () => Promise<unknown>) => {
    setBezig(true);
    setFout(false);
    let gelukt = true;
    try {
      await wat();
    } catch (e) {
      console.error(e);
      setFout(true);
      gelukt = false;
    }
    await laad();
    setBezig(false);
    return gelukt;
  };
  const stel = (w: AppWijziging) =>
    probeer(async () => {
      const r = await api('/api/appbeheer', { inhoud: w });
      if (!r.ok) throw new Error(`Bewaren mislukt (${r.status})`);
    });

  const verstuurPin = async (w: AppWijziging): Promise<Uitkomst> => {
    try {
      const r = await api('/api/appbeheer', { inhoud: w, lid: ik });
      if (r.status === 422) return 'fout';
      if (r.status === 429) return 'dicht';
      if (!r.ok) throw new Error(`Aanmelden mislukt (${r.status})`);
      bewaarBeheerbewijs(((await r.json()) as { bewijs: string }).bewijs);
      return 'ok';
    } catch (e) {
      console.error(e);
      return 'storing';
    }
  };
  const ververs = () => {
    setFout(false);
    void laad();
  };

  return (
    <div className="pagina">
      <AlgemeneKop />
      <main className="inhoud smal appbeheer">
        <div className="stapel-4">
          <Link to="/" className="terug">Terug naar de vakanties</Link>
          <h1 className="titel">App beheren</h1>
          <span className="grijs">Voor het uitzoeken, de limieten en de gezinnen.</span>
        </div>
        {!antwoord && !fout && <p>Laden…</p>}
        {fout && <p role="alert">Dit lukt nu niet. <button type="button" className="tekstknop" onClick={ververs}>Probeer het opnieuw</button></p>}
        {antwoord && antwoord.stand !== 'open' && (
          <PinFormulier key={antwoord.stand} soort={antwoord.stand === 'nieuw' ? 'pinNieuw' : 'aanmelden'} naam={antwoord.naam} verstuur={verstuurPin} klaar={ververs} />
        )}
        {antwoord?.stand === 'open' && (
          <>
            <div className="tussen">
              <span>Aangemeld als <strong>{antwoord.naam}</strong></span>
              <div className="knoppen">
                {!wijzigPin && <button type="button" className="knop" onClick={() => setWijzigPin(true)}>Pincode wijzigen</button>}
                <button type="button" className="knop" onClick={() => { setWijzigPin(false); bewaarBeheerbewijs(''); ververs(); }}>Afmelden</button>
              </div>
            </div>
            {wijzigPin && <PinFormulier soort="pinWijzig" naam={antwoord.naam} verstuur={verstuurPin} klaar={() => setWijzigPin(false)} />}
            <UitzoekBeheer gegevens={antwoord.gegevens} doe={stel} bezig={bezig} />
            <GezinnenBeheer gezinnen={antwoord.gegevens.gezinnen} doe={(w) => probeer(() => bewaar(w))} bezig={bezig} />
          </>
        )}
      </main>
    </div>
  );
}
