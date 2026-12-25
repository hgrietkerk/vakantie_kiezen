import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { GEZIN } from '../lib/opslag';
import { initiaal, usePlanner } from '../lib/planner';
import { aantal, datum, duurTekst, spelingTekst } from '../lib/tekst';

type Tab = 'kaart' | 'routes' | 'beheer';

export function useTitel(titel: string) {
  useEffect(() => {
    document.title = `${titel} – Vakantiekiezer`;
  }, [titel]);
}

function Kop({ tab }: { tab: Tab }) {
  const { reis, ik, naam } = usePlanner();
  const actief = (t: Tab) => (t === tab ? ('page' as const) : undefined);
  return (
    <header className="kop">
      <Link to="/" className="kop__naam">Vakantiekiezer</Link>
      <nav className="kop__nav">
        <Link to="/" aria-current={actief('kaart')}>Kaart</Link>
        <Link to="/routes" aria-current={actief('routes')}>Reisroutes</Link>
        <Link to="/beheer" aria-current={actief('beheer')}>Beheer</Link>
      </nav>
      <Link to="/instellingen" className="kop__reis">
        <strong>{datum(reis.vertrek, 0, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}</strong>
        <span>{spelingTekst(reis.speling)}</span>
        <span>{duurTekst(reis.dagen)}</span>
        <span>{aantal(reis.personen, 'reiziger', 'reizigers')}</span>
        <u>Wijzig</u>
      </Link>
      <Link to="/gezin" className="kop__gezin" aria-label={`Gezin. Jij bent ${ik && naam(ik)}`}>
        {GEZIN.map((g) => (
          <span key={g} title={naam(g)} className={g === ik ? 'ik' : undefined}>{initiaal(naam(g))}</span>
        ))}
      </Link>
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
        <Link to="/routes" aria-current={actief('routes')}>Reisroutes</Link>
        <Link to="/beheer" aria-current={actief('beheer')}>Beheer</Link>
      </nav>
    </div>
  );
}
