import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { GEZIN } from '../data/voorbeeld';
import { usePlanner } from '../lib/planner';
import { aantal, datum, duurTekst, spelingTekst } from '../lib/tekst';

type Tab = 'kaart' | 'routes';

export function useTitel(titel: string) {
  useEffect(() => {
    document.title = `${titel} – Waarheen?`;
  }, [titel]);
}

function Kop({ tab }: { tab: Tab }) {
  const { reis } = usePlanner();
  const actief = (t: Tab) => (t === tab ? ('page' as const) : undefined);
  return (
    <header className="kop">
      <Link to="/" className="kop__naam">Waarheen?</Link>
      <nav className="kop__nav">
        <Link to="/" aria-current={actief('kaart')}>Kaart</Link>
        <Link to="/routes" aria-current={actief('routes')}>Reisroutes</Link>
      </nav>
      <Link to="/instellingen" className="kop__reis">
        <strong>{datum(reis.vertrek, 0, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}</strong>
        <span>{spelingTekst(reis.speling)}</span>
        <span>{duurTekst(reis.dagen)}</span>
        <span>{aantal(reis.personen, 'reiziger', 'reizigers')}</span>
        <u>Wijzig</u>
      </Link>
      <div className="kop__gezin" role="img" aria-label="Gezinsleden A, B, C en D">
        {GEZIN.map((g) => <span key={g}>{g}</span>)}
      </div>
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
        <Link to="/routes/cr" aria-current={actief('routes')}>Reisroutes</Link>
      </nav>
    </div>
  );
}
