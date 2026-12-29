import type { Rit, Route } from '../data/types';
import { Link } from '../lib/nav';
import { usePlanner } from '../lib/planner';
import { alleRitten, dagenVoor, maxRijuren, ritTekst, urenTekst } from '../lib/rit';
import { VervoerIcoon } from './Vervoer';

/** Afstand en rijtijd, met een waarschuwing als dat te veel is voor een dag. */
export function RitTekst({ rit }: { rit: Rit }) {
  const { reis } = usePlanner();
  const max = maxRijuren(reis);
  return (
    <span className="rit">
      {ritTekst(rit)}
      {rit.uren > max && <strong>Te lang voor één dag, reken op {dagenVoor(rit, max)} dagen</strong>}
    </span>
  );
}

/** De rit vanaf huis naar de eerste stop. */
export function RitVanHuis({ rit }: { rit: Rit }) {
  return (
    <div className="vervoerregel">
      <VervoerIcoon vervoer="auto" />
      <span>Vanaf {rit.van}</span>
      <RitTekst rit={rit} />
    </div>
  );
}

/** Staat boven de route als er ritten te lang zijn. */
export function RittenMelding({ route, terug }: { route: Route; terug?: Rit }) {
  const { reis } = usePlanner();
  const max = maxRijuren(reis);
  const teLang = alleRitten(route.stops, terug).filter((r) => r.uren > max).length;
  if (!teLang) return null;
  return (
    <section className="tip" role="status">
      <h2>{teLang === 1 ? 'Eén rit is' : `${teLang} ritten zijn`} langer dan {urenTekst(max)}</h2>
      <p>
        Dat is meer dan jullie op een dag willen rijden. Voeg zelf een stop toe, of kies “Zoek opnieuw uit” bij{' '}
        <Link to={`/locatie/${route.id}`}>{route.naam}</Link>. Dan komen er overnachtingen onderweg bij.
      </p>
    </section>
  );
}
