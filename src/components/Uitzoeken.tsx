import { useNavigate } from 'react-router-dom';
import type { Plaats, Reis } from '../data/types';
import { usePlanner } from '../lib/planner';

/** Verwijderen en (opnieuw) laten uitzoeken van een plaats die het gezin zelf toevoegde. */
export function PlaatsActies({ plaats: p, opnieuw }: { plaats: Plaats; opnieuw?: boolean }) {
  const navigate = useNavigate();
  const { stemmen, verwijder, zoekUit, zoekstand } = usePlanner();
  const { bezig } = zoekstand(p.id);

  const weg = () => {
    const n = stemmen[p.id].length;
    if (!window.confirm(`${p.naam} verwijderen${n ? ', met alle stemmen' : ''}?`)) return;
    navigate('/');
    verwijder(p.id);
  };

  return (
    <>
      <button type="button" className="knop" onClick={weg}>Verwijderen</button>
      <button type="button" className={opnieuw ? 'knop' : 'knop knop--accent'} disabled={bezig} onClick={() => zoekUit(p.id)}>
        {bezig ? 'Claude is bezig…' : opnieuw ? 'Opnieuw uitzoeken' : 'Laat Claude uitzoeken'}
      </button>
    </>
  );
}

const zelfde = (a: Reis, b: Reis) => a.vertrek === b.vertrek && a.dagen === b.dagen && a.personen === b.personen;

/** Hoe het uitzoeken ervoor staat. Zonder `reis` is de plaats nog nooit uitgezocht. */
export function Zoekmelding({ id, reis: toen }: { id: string; reis?: Reis }) {
  const { reis, zoekstand } = usePlanner();
  const { bezig, fout } = zoekstand(id);
  const [kop, tekst] = bezig
    ? ['Claude zoekt deze plaats uit', 'Dit duurt een paar minuten. Je kunt intussen verder kijken; het resultaat komt hier vanzelf te staan.']
    : fout
      ? ['Uitzoeken is niet gelukt', 'Probeer het later opnieuw.']
      : !toen
        ? ['Nog niet uitgezocht', 'Claude kan op internet zoeken naar activiteiten, vluchten en prijzen voor jullie reis. Stemmen kan al wel.']
        : !zelfde(toen, reis)
          ? ['Jullie reis is gewijzigd', 'Deze gegevens horen bij de vorige datum, reisduur of het vorige aantal reizigers. Laat Claude het opnieuw uitzoeken.']
          : [];
  return kop ? (
    <section className="tip" role="status">
      <h2>{kop}</h2>
      <p>{tekst}</p>
    </section>
  ) : null;
}
