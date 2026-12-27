import { useNavigate } from 'react-router-dom';
import { useTitel } from '../components/Pagina';
import { useGezin } from '../lib/gezin';
import { VakantieFormulier } from './VakantieFormulier';

export function NieuweVakantie() {
  useTitel('Nieuwe vakantie');
  const navigate = useNavigate();
  const { leden, bewaar } = useGezin();
  return (
    <VakantieFormulier
      kop="Nieuwe vakantie"
      begin={{ naam: '', gebied: 'wereld', reis: { vertrek: '', speling: 1, dagen: 7, personen: leden.length } }}
      bewaar={async (v) => {
        const id = await bewaar({ soort: 'vakantie', ...v });
        navigate(`/v/${id}`);
      }}
      knop="Vakantie aanmaken"
      terug="/"
    />
  );
}
