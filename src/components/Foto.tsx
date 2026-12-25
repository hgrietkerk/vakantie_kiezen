import { useEffect, useState } from 'react';
import type { Locatie } from '../data/types';
import { haalFoto, type Foto as FotoType } from '../lib/foto';

export function Foto({ locatie: { naam, onderzoek }, mobiel }: { locatie: Locatie; mobiel?: boolean }) {
  const [foto, setFoto] = useState<FotoType | 'laden' | null>('laden');
  const onderwerpen = onderzoek.fotos.join('|');

  useEffect(() => {
    let actueel = true;
    setFoto('laden');
    haalFoto(naam, onderwerpen ? onderwerpen.split('|') : []).then(
      (f) => actueel && setFoto(f),
      () => actueel && setFoto(null),
    );
    return () => {
      actueel = false;
    };
  }, [naam, onderwerpen]);

  const vak = mobiel ? 'foto foto--mobiel' : 'foto';
  if (foto === null || foto === 'laden') return <div className={vak}>{foto ? 'Foto laden…' : `Geen foto van ${naam} gevonden`}</div>;
  return (
    <figure className="fotolijst">
      <img className={vak} src={foto.adres} alt={foto.onderwerp} onError={() => setFoto(null)} />
      <figcaption>
        {foto.onderwerp}. Foto: <a href={foto.pagina} target="_blank" rel="noreferrer">{foto.maker}</a>
        {foto.licentie && ', '}
        {foto.licentieAdres
          ? <a href={foto.licentieAdres} target="_blank" rel="noreferrer">{foto.licentie}</a>
          : foto.licentie}
      </figcaption>
    </figure>
  );
}
