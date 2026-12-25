import { useEffect, useState } from 'react';
import type { Plaats } from '../data/types';
import { usePlanner } from '../lib/planner';
import { dagenTekst, datum } from '../lib/tekst';
import { haalWeer, uren, weerPeriodes, weerZin, type Weer as WeerType } from '../lib/weer';

const graden = (n: number) => `${Math.round(n)}°`;

/** De temperatuurbalk loopt van -10 tot 40 graden. */
const opSchaal = (graad: number) => Math.min(100, Math.max(0, (graad + 10) * 2));

interface Blok {
  naam: string;
  waarde: string;
  eenheid?: string;
  uitleg: string;
  kleur: 'temperatuur' | 'zon' | 'regen' | 'vocht';
  /** Begin en eind van de balk, in procenten. */
  van?: number;
  tot: number;
}

function blokken(w: WeerType, reisdagen: number): Blok[] {
  const regendagen = Math.round(w.regendagen);
  return [
    {
      naam: 'Temperatuur', waarde: graden(w.gemiddeld), eenheid: 'gemiddeld', kleur: 'temperatuur',
      uitleg: `Overdag ${graden(w.overdag)}, ’s\u00a0nachts\u00a0${graden(w.nacht)}`, van: opSchaal(w.nacht), tot: opSchaal(w.overdag),
    },
    {
      naam: 'Zon', waarde: uren(w.zon), eenheid: 'uur per dag', kleur: 'zon',
      uitleg: `Van ${uren(w.daglicht)} uur daglicht`, tot: (w.zon / w.daglicht) * 100,
    },
    {
      naam: 'Regen', waarde: String(regendagen), eenheid: regendagen === 1 ? 'dag' : 'dagen', kleur: 'regen',
      uitleg: `Van de ${dagenTekst(reisdagen)}, samen ${Math.round(w.regenMm)} mm`, tot: (w.regendagen / reisdagen) * 100,
    },
    {
      naam: 'Luchtvochtigheid', waarde: `${Math.round(w.vocht)}%`, kleur: 'vocht',
      uitleg: `Voelt overdag als ${graden(w.gevoel)}`, tot: w.vocht,
    },
  ];
}

/** Het weer van de afgelopen jaren in de reisperiode, met de toelichting van Claude als die er is. */
export function Weer({ plaats: p, toelichting, rondreis }: { plaats: Plaats; toelichting?: string; rondreis?: boolean }) {
  const { reis: { vertrek, dagen } } = usePlanner();
  const [uitkomst, setUitkomst] = useState<WeerType | 'laden' | 'mislukt'>('laden');

  useEffect(() => {
    let actueel = true;
    setUitkomst('laden');
    haalWeer(p, { vertrek, dagen }).then(
      (w) => actueel && setUitkomst(w ?? 'mislukt'),
      () => actueel && setUitkomst('mislukt'),
    );
    return () => {
      actueel = false;
    };
  }, [p.lat, p.lon, vertrek, dagen]);

  const jaren = weerPeriodes({ vertrek, dagen }).map((x) => x.van.slice(0, 4));
  const dag = (n: number) => datum(vertrek, n, { day: 'numeric', month: 'long' });

  return (
    <section className="weer">
      <h2>Weer in jullie periode</h2>
      {typeof uitkomst === 'string' ? (
        <p className="grijs" role="status">
          {uitkomst === 'laden' ? 'Weergegevens laden…' : 'De weergegevens zijn nu niet beschikbaar.'}
        </p>
      ) : (
        <>
          <p className="weer__zin">{weerZin(uitkomst, dagen)}</p>
          <dl className="weer__blokken">
            {blokken(uitkomst, dagen).map((b) => (
              <div key={b.naam}>
                <dt>{b.naam}</dt>
                <dd className="weer__waarde"><strong>{b.waarde}</strong> {b.eenheid}</dd>
                <dd className={`weer__balk weer__balk--${b.kleur}`} aria-hidden="true">
                  <span style={{ marginLeft: `${b.van ?? 0}%`, width: `${b.tot - (b.van ?? 0)}%` }} />
                </dd>
                <dd className="grijs">{b.uitleg}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      {toelichting && <p>{toelichting}</p>}
      {typeof uitkomst !== 'string' && (
        <small>
          Gemiddelde van {dag(0)} t/m {dag(dagen - 1)} in {jaren.at(-1)} t/m {jaren[0]}
          {(rondreis || !p.land) && `, berekend voor ${p.land ? p.naam : `het midden van ${p.naam}`}. Elders kan het anders zijn`}. Een uur telt als regen vanaf 0,5 mm.{' '}
          Weergegevens van <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>{' '}
          (<a href="https://creativecommons.org/licenses/by/4.0/deed.nl" target="_blank" rel="noreferrer">CC BY 4.0</a>).
        </small>
      )}
    </section>
  );
}
