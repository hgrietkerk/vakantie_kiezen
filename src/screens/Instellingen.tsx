import { useTitel } from '../components/Pagina';
import { useGezin } from '../lib/gezin';
import { useNavigate } from '../lib/nav';
import { usePlanner } from '../lib/planner';
import { VakantieFormulier } from './VakantieFormulier';

/** De gekozen vakantie wijzigen. */
export function Instellingen() {
  useTitel('Reisinstellingen');
  const navigate = useNavigate();
  const { bewaar } = useGezin();
  const { vakantie, reis, zetReis } = usePlanner();
  return (
    <VakantieFormulier
      kop="Onze reis"
      begin={{ naam: vakantie.naam, gebied: vakantie.gebied, reis }}
      bewaar={async (v) => {
        await bewaar({ soort: 'vakantie', id: vakantie.id, ...v });
        // Dan staat de reis hier ook meteen goed, zonder te wachten op verversen.
        zetReis(v.reis);
        navigate('/');
      }}
      knop="Opslaan"
      terug={`/v/${vakantie.id}`}
    />
  );
}
