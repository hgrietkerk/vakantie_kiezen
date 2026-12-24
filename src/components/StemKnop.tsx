import { usePlanner, useStem, vindLocatie } from '../lib/planner';
import { stemmenTekst } from '../lib/tekst';
import { Hart } from './Hart';

interface Props {
  id: string;
  /** Wat er naast het hart staat: de actie, "2 stemmen" of alleen "2". */
  toon?: 'actie' | 'stemmen' | 'aantal';
  groot?: boolean;
}

export function StemKnop({ id, toon = 'actie', groot }: Props) {
  const { stemmers, mee, wissel } = useStem(id);
  const { plaatsen } = usePlanner();
  const naam = (vindLocatie(id) ?? plaatsen.find((p) => p.id === id))?.naam;
  const n = stemmers.length;
  const tekst = { actie: mee ? 'Gestemd' : 'Stem', stemmen: stemmenTekst(n), aantal: n }[toon];
  const klasse = ['stemknop', groot && 'stemknop--groot', toon === 'aantal' && 'stemknop--smal'];
  return (
    <button
      type="button"
      className={klasse.filter(Boolean).join(' ')}
      aria-pressed={mee}
      aria-label={`${mee ? 'Stem intrekken voor' : 'Stem op'} ${naam}, ${stemmenTekst(n)}`}
      onClick={wissel}
    >
      <Hart vol={mee} />
      <span>{tekst}</span>
    </button>
  );
}
