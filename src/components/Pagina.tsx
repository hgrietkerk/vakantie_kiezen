import { useEffect, type ReactNode } from 'react';
import { Link as LinkBuiten, useLocation } from 'react-router-dom';
import { useGezin } from '../lib/gezin';
import { Link } from '../lib/nav';
import { initiaal, usePlanner } from '../lib/planner';
import { aantal, datum, duurTekst, spelingTekst } from '../lib/tekst';

type Tab = 'kaart' | 'routes' | 'beheer';

export function useTitel(titel: string) {
  useEffect(() => {
    document.title = `${titel} – Vakantiekiezer`;
  }, [titel]);
}

/** De initialen van het gezin, met de weg naar wie je bent. */
function Gezinsleden() {
  const { ik, naam, leden } = useGezin();
  const { pathname } = useLocation();
  return (
    <LinkBuiten to="/gezin" state={{ terug: pathname }} className="kop__gezin" aria-label={`Gezin. Jij bent ${ik && naam(ik)}`}>
      {leden.map(({ id }) => (
        <span key={id} title={naam(id)} className={id === ik ? 'ik' : undefined}>{initiaal(naam(id))}</span>
      ))}
    </LinkBuiten>
  );
}

/** Voor de schermen die niet bij één vakantie horen. */
export const AlgemeneKop = () => (
  <header className="kop kop--algemeen">
    <LinkBuiten to="/" className="kop__naam">Vakantiekiezer</LinkBuiten>
    <Gezinsleden />
  </header>
);

function Kop({ tab }: { tab: Tab }) {
  const { vakantie, reis } = usePlanner();
  const actief = (t: Tab) => (t === tab ? ('page' as const) : undefined);
  return (
    <header className="kop">
      <LinkBuiten to="/" className="kop__naam" title="Alle vakanties">Vakantiekiezer</LinkBuiten>
      <nav className="kop__nav">
        <Link to="/" aria-current={actief('kaart')}>Kaart</Link>
        <Link to="/beheer" aria-current={actief('beheer')}>Overzicht reisdoelen</Link>
        <Link to="/routes" aria-current={actief('routes')}>Vergelijken reisroutes</Link>
      </nav>
      <Link to="/instellingen" className="kop__reis">
        <strong>{vakantie.naam}</strong>
        <span>{datum(reis.vertrek, 0, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}</span>
        <span>{spelingTekst(reis.speling)}</span>
        <span>{duurTekst(reis.dagen)}</span>
        <span>{aantal(reis.personen, 'reiziger', 'reizigers')}</span>
        <u>Wijzig</u>
      </Link>
      <Gezinsleden />
    </header>
  );
}

interface Props {
  titel: string;
  tab: Tab;
  children: ReactNode;
}

export function Pagina({ titel, tab, vol, className = '', children }: Props & { vol?: boolean; className?: string }) {
  useTitel(titel);
  return (
    <div className="pagina">
      <Kop tab={tab} />
      <main className={vol ? 'vol' : `inhoud ${className}`}>{children}</main>
    </div>
  );
}

/** Telefoonscherm met de navigatie onderin. */
export function MobielScherm({ titel, tab, children }: Props) {
  useTitel(titel);
  const actief = (t: Tab) => (t === tab ? ('page' as const) : undefined);
  return (
    <div className="pagina">
      <main className="vol">{children}</main>
      <nav className="ondernav">
        <Link to="/" aria-current={actief('kaart')}>Kaart</Link>
        <Link to="/beheer" aria-current={actief('beheer')}>Reisdoelen</Link>
        <Link to="/routes" aria-current={actief('routes')}>Reisroutes</Link>
      </nav>
    </div>
  );
}
