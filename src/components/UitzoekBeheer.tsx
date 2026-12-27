import { useState, type FormEvent } from 'react';
import { ABONNEMENT_CREDITS, CREDITS_PER_DOLLAR, MAX_LIMIET, type AppGegevens, type AppWijziging } from '../lib/appbeheer';
import type { Betaalwijze } from '../lib/opslag';
import { aantal, datum } from '../lib/tekst';
import { Keuze } from './Keuze';

interface Props {
  gegevens: AppGegevens;
  doe: (w: AppWijziging) => Promise<boolean>;
  bezig: boolean;
}

const NAAM: Record<Betaalwijze, string> = { eigen: 'Eigen API-sleutel', netlify: 'Netlify-tegoed' };
const dollar = (n: number) => '$ ' + n.toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function Meter({ label, nu, max }: { label: string; nu: number; max: number }) {
  return (
    <div className="stapel-4">
      <div className="tussen"><span>{label}</span><strong>{nu} van {max}</strong></div>
      <div className="meter" aria-hidden="true"><span style={{ width: `${max ? Math.min(100, (nu / max) * 100) : 100}%` }} /></div>
    </div>
  );
}

function ApiBlok({ wijze, gegevens, doe, bezig }: Props & { wijze: Betaalwijze }) {
  const { verbruik: { [wijze]: v }, limieten: { [wijze]: limiet }, betaalwijze } = gegevens;
  const [dag, setDag] = useState(String(limiet.dag));
  const [maand, setMaand] = useState(String(limiet.maand));
  const anders = Number(dag) !== limiet.dag || Number(maand) !== limiet.maand;
  const bewaar = (e: FormEvent) => {
    e.preventDefault();
    if (!bezig) void doe({ soort: 'limiet', betaalwijze: wijze, limiet: { dag: Number(dag), maand: Number(maand) } });
  };
  const credits = Math.round(v.kosten * CREDITS_PER_DOLLAR);
  const veld = (label: string, waarde: string, zet: (w: string) => void, max: number) => (
    <label className="stapel-4">
      <span>{label}</span>
      <input className="veld" type="number" inputMode="numeric" min={0} max={max} step={1} required value={waarde} onChange={(e) => zet(e.target.value)} />
    </label>
  );
  return (
    <section className="blok stapel-14">
      <div className="tussen">
        <h3>{NAAM[wijze]}</h3>
        {betaalwijze === wijze && <strong className="nu">Nu in gebruik</strong>}
      </div>
      {wijze === 'eigen' && !gegevens.eigenSleutel && <p>Er is geen eigen API-sleutel ingesteld.</p>}
      <Meter label="Plaatsen uitgezocht deze maand" nu={v.maand} max={limiet.maand} />
      <Meter label="Vandaag" nu={v.vandaag} max={limiet.dag} />
      <div className="stapel-4">
        <small>
          {v.gemeten
            ? `Gemeten deze maand: ${aantal(v.gemeten, 'plaats', 'plaatsen')}, ${aantal(v.aanvragen, 'aanvraag', 'aanvragen')} aan de API, naar schatting ${
              wijze === 'netlify' ? `${credits.toLocaleString('nl-NL')} credits` : dollar(v.kosten)}.`
            : 'Deze maand zijn er nog geen kosten gemeten.'}
        </small>
        {wijze === 'netlify' ? (
          <small>
            In het Pro-abonnement zitten minstens {ABONNEMENT_CREDITS.toLocaleString('nl-NL')} credits per maand, voor al je Netlify-projecten samen. Een nieuwe versie live zetten kost er 15.
            Zijn ze op, dan gaan al je sites op pauze. <a href="https://app.netlify.com/teams/hgrietkerk/billing/general" target="_blank" rel="noreferrer">Bekijk je tegoed bij Netlify</a>
          </small>
        ) : (
          <small>
            Hier hoort geen abonnement bij: je betaalt per gebruik van je tegoed bij Anthropic. <a href="https://platform.claude.com/settings/billing" target="_blank" rel="noreferrer">Bekijk je tegoed bij Anthropic</a>
          </small>
        )}
        {v.eerder.length > 0 && (
          <small>Eerder: {v.eerder.slice(0, 6).map((m) => `${datum(`${m.maand}-01`, 0, { month: 'long', year: 'numeric' })} ${m.aantal}`).join(', ')}.</small>
        )}
      </div>
      <form className="limieten" onSubmit={bewaar}>
        {veld('Maximum per maand', maand, setMaand, MAX_LIMIET.maand)}
        {veld('Maximum per dag', dag, setDag, MAX_LIMIET.dag)}
        <button type="submit" className={anders ? 'knop knop--accent' : 'knop'} disabled={!anders || bezig}>Opslaan</button>
      </form>
    </section>
  );
}

/** Waar het uitzoeken van betaald wordt, hoeveel er is gebruikt en wat het maximum is. */
export function UitzoekBeheer(p: Props) {
  const { betaalwijze, eigenSleutel } = p.gegevens;
  return (
    <section className="stapel-14">
      <div className="stapel-2">
        <h2>Uitzoeken</h2>
        <small>De aantallen en maxima gelden voor alle gezinnen samen.</small>
      </div>
      {eigenSleutel && (
        <div className="stapel-8">
          <strong>Betalen met</strong>
          <Keuze
            opties={(['eigen', 'netlify'] as const).map((w) => ({ waarde: w, label: NAAM[w] }))}
            waarde={betaalwijze}
            kies={(w) => void p.doe({ soort: 'betaalwijze', betaalwijze: w })}
          />
        </div>
      )}
      {(['eigen', 'netlify'] as const).map((w) => (
        <ApiBlok key={`${w}-${JSON.stringify(p.gegevens.limieten[w])}`} wijze={w} {...p} />
      ))}
      <section className="blok stapel-8">
        <h3>Gratis diensten</h3>
        <small>Deze vraagt elk apparaat zelf op. De app telt ze niet.</small>
        <ul className="diensten">
          <li><strong>OpenStreetMap</strong> voor het zoeken van plaatsen: maximaal 1 aanvraag per seconde.</li>
          <li><strong>Open-Meteo</strong> voor het weer: maximaal 10.000 aanvragen per dag.</li>
          <li><strong>Wikipedia</strong> voor de foto's en <strong>OpenFreeMap</strong> voor de kaart: geen vast aantal.</li>
        </ul>
      </section>
    </section>
  );
}
