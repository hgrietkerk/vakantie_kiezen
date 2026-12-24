import { useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import wereld from '../assets/wereld.webp';
import type { Locatie } from '../data/types';
import { NIEUW_ID } from '../data/voorbeeld';
import { KAARTLOCATIES, usePlanner, vindLocatie } from '../lib/planner';
import { euro } from '../lib/tekst';
import { Hart } from './Hart';

const op = (x: number, y: number) => ({ left: `${x}%`, top: `${y}%` });

function Speld({ locatie: l }: { locatie: Locatie }) {
  const { stemmen } = usePlanner();
  return (
    <Link
      to={`/locatie/${l.id}`}
      className={l.kaart.onder ? 'speld speld--onder' : 'speld'}
      style={op(l.kaart.x, l.kaart.y)}
    >
      <span className="speld__label">
        <strong>{l.naam}</strong>
        <span className="speld__regel">
          <span>{euro(l.totaal)}</span>
          <Hart vol maat={12} />
          <span aria-label="stemmen">{stemmen[l.id].length}</span>
        </span>
      </span>
      <span className="speld__lijn" />
    </Link>
  );
}

function Zoeken() {
  const navigate = useNavigate();
  const { bezig } = usePlanner();
  const nieuw = bezig ? '/uitzoeken' : '/bevestigen';
  const plaatsen: [string, string][] = [
    ...KAARTLOCATIES.map((l): [string, string] => [l.naam, `/locatie/${l.id}`]),
    ['Costa Rica', nieuw],
    ['La Fortuna', nieuw],
  ];

  const zoek = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const veld = e.currentTarget.elements.namedItem('zoek') as HTMLInputElement;
    const vraag = veld.value.trim().toLowerCase();
    if (!vraag) return;
    const gevonden = plaatsen.find(([naam]) => naam.toLowerCase().includes(vraag));
    if (gevonden) return navigate(gevonden[1]);
    veld.setCustomValidity('Deze plaats staat nog niet in de voorbeeldgegevens.');
    veld.reportValidity();
  };

  return (
    <form className="zoek" role="search" onSubmit={zoek} noValidate>
      <label htmlFor="zoek">Klik op de kaart of zoek een plaats</label>
      <input
        id="zoek"
        name="zoek"
        className="veld"
        type="text"
        placeholder="Land, streek of stad"
        onInput={(e) => e.currentTarget.setCustomValidity('')}
      />
    </form>
  );
}

const MAX_ZOOM = 4;

export function Wereldkaart({ children }: { children?: ReactNode }) {
  const { bezig } = usePlanner();
  const [zoom, setZoom] = useState(1);
  const venster = useRef<HTMLDivElement>(null);
  const vorige = useRef(1);
  const nieuw = vindLocatie(NIEUW_ID)!;

  // Houd het midden van het beeld op zijn plaats bij in- en uitzoomen.
  useLayoutEffect(() => {
    const el = venster.current!;
    const factor = zoom / vorige.current;
    vorige.current = zoom;
    if (factor === 1) return;
    el.scrollLeft = (el.scrollLeft + el.clientWidth / 2) * factor - el.clientWidth / 2;
    el.scrollTop = (el.scrollTop + el.clientHeight / 2) * factor - el.clientHeight / 2;
  }, [zoom]);

  return (
    <div className="wereld">
      <div className="wereld__venster" ref={venster}>
        <div className="wereld__kaart" style={{ width: `calc(max(100%, 960px) * ${zoom})` }}>
          <img src={wereld} alt="Wereldkaart" />
          <div className="thuis" style={op(48.3, 28.3)} />
          <span className="thuis__naam" style={op(48.3, 28.3)}>Amsterdam</span>
          {children ? (
            <span aria-hidden="true" className="plek" style={op(nieuw.kaart.x, nieuw.kaart.y)} />
          ) : bezig ? (
            <Link
              to="/uitzoeken"
              aria-label="Costa Rica, Claude is bezig"
              className="plek"
              style={op(nieuw.kaart.x, nieuw.kaart.y)}
            />
          ) : (
            <Link
              to="/bevestigen"
              aria-label="Klik hier op de kaart: La Fortuna, Costa Rica"
              className="klikplek"
              style={op(nieuw.kaart.x, nieuw.kaart.y)}
            >
              <span />
            </Link>
          )}
          {children}
          {KAARTLOCATIES.map((l) => <Speld key={l.id} locatie={l} />)}
        </div>
      </div>
      <Zoeken />
      <div className="zoom">
        <button type="button" aria-label="Inzoomen" onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z * 1.5))}>+</button>
        <button type="button" aria-label="Uitzoomen" onClick={() => setZoom((z) => Math.max(1, z / 1.5))}>−</button>
      </div>
    </div>
  );
}
