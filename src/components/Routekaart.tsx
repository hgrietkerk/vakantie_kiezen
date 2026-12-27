import { AttributionControl, LngLatBounds, Map as Kaart, type GeoJSONSource } from 'maplibre-gl';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Stop } from '../data/types';
import { lijnNaar, schikPassend, type Labelplek, type Lijn } from '../lib/labels';
import { maakLijnen, maakPinnen, pinVak, plaatsIconen, spreidPinnen } from '../lib/route';
import { nachtenTekst } from '../lib/tekst';
import { maakStijl, Punt, STIJL, Zoomknoppen } from './kaartbasis';
import { VervoerIcoon, VERVOERNAAM } from './Vervoer';

export interface RoutekaartProps {
  stops: Stop[];
  /** Een vast plaatje, zonder slepen en zoomen. */
  vast?: boolean;
  /** Klik op een plaats. */
  kies: (naam: string) => void;
}

interface Pinplek {
  /** Null als er geen plek voor het label is; na inzoomen wel. */
  plek: Labelplek | null;
  /** Zonder nachten. */
  kort: boolean;
  /** Waar het lijntje naar het label eindigt. */
  eind: { x: number; y: number } | null;
  schuif: [number, number];
}

/** De stops van een reis, verbonden met lijnen waarop het vervoer staat. */
export default function Routekaart({ stops, vast, kies }: RoutekaartProps) {
  const vak = useRef<HTMLDivElement>(null);
  const [kaart, setKaart] = useState<Kaart | null>(null);
  const [stijlKlaar, setStijlKlaar] = useState(false);
  const [mislukt, setMislukt] = useState(false);
  const [plekken, setPlekken] = useState<Pinplek[]>([]);
  const [schuif, setSchuif] = useState<([number, number] | null)[]>([]);
  const pinnen = useMemo(() => maakPinnen(stops), [stops]);
  const lijnen = useMemo(() => maakLijnen(stops), [stops]);

  useEffect(() => {
    let k: Kaart;
    try {
      k = new Kaart({
        container: vak.current!,
        interactive: !vast,
        // Scrollen over de kaart blijft de pagina scrollen.
        cooperativeGestures: !vast,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        attributionControl: false,
        locale: {
          'Map.Title': 'Kaart van de reisroute',
          'CooperativeGesturesHandler.WindowsHelpText': 'Houd Ctrl ingedrukt en scroll om te zoomen',
          'CooperativeGesturesHandler.MacHelpText': 'Houd ⌘ ingedrukt en scroll om te zoomen',
          'CooperativeGesturesHandler.MobileHelpText': 'Gebruik twee vingers om de kaart te bewegen',
        },
      });
    } catch (e) {
      console.error(e);
      setMislukt(true);
      return;
    }
    k.setStyle(STIJL, { transformStyle: maakStijl });
    k.touchZoomRotate.disableRotation();
    k.keyboard.disableRotation();
    k.addControl(new AttributionControl({ compact: true }), 'bottom-left');
    k.on('style.load', () => {
      k.addSource('route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      const lijn = { type: 'line', source: 'route', layout: { 'line-cap': 'round' } } as const;
      k.addLayer({ ...lijn, id: 'route-rand', paint: { 'line-color': '#fff', 'line-width': 7 } });
      k.addLayer({ ...lijn, id: 'route-land', filter: ['!=', ['get', 'vervoer'], 'vliegtuig'], paint: { 'line-color': '#a83a0c', 'line-width': 3 } });
      k.addLayer({ ...lijn, id: 'route-lucht', filter: ['==', ['get', 'vervoer'], 'vliegtuig'], paint: { 'line-color': '#a83a0c', 'line-width': 3, 'line-dasharray': [1, 2] } });
      setStijlKlaar(true);
    });
    // Daarna ingeklapt, anders ligt de bronvermelding op een smalle kaart over de route.
    k.once('idle', () => {
      if (k.getContainer().clientWidth < 600) k.getContainer().querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
    });
    setKaart(k);
    return () => {
      k.remove();
      setKaart(null);
      setStijlKlaar(false);
    };
  }, [vast]);

  useEffect(() => {
    if (!kaart || !stijlKlaar) return;
    kaart.getSource<GeoJSONSource>('route')?.setData({
      type: 'FeatureCollection',
      features: lijnen.map(({ vervoer, van, naar }) => ({
        type: 'Feature', properties: { vervoer }, geometry: { type: 'LineString', coordinates: [van, naar] },
      })),
    });
  }, [kaart, stijlKlaar, lijnen]);

  // Alleen als er andere plaatsen op staan, niet bij een nacht meer of minder.
  const punten = pinnen.map((p) => `${p.lon},${p.lat}`).sort().join(' ');
  useEffect(() => {
    if (!kaart) return;
    const inBeeld = () => {
      const rand = new LngLatBounds();
      for (const plek of punten.split(' ')) rand.extend(plek.split(',').map(Number) as [number, number]);
      const { clientWidth: b, clientHeight: h } = kaart.getContainer();
      kaart.fitBounds(rand, { maxZoom: 9, padding: { top: h * 0.16, bottom: h * 0.2, left: b * 0.16, right: b * 0.16 }, animate: false });
    };
    inBeeld();
    kaart.on('resize', inBeeld);
    return () => {
      kaart.off('resize', inBeeld);
    };
  }, [kaart, punten]);

  useEffect(() => {
    if (!kaart) return;
    const el = kaart.getContainer();
    const schik = () => {
      const maat = { b: el.clientWidth, h: el.clientHeight };
      const echt = pinnen.map((p) => {
        const { x, y } = kaart.project([p.lon, p.lat]);
        return { x, y, nrs: p.nrs.length };
      });
      const opKaart = spreidPinnen(echt);
      const ritten = lijnen.map((l) => ({ van: kaart.project(l.van), naar: kaart.project(l.naar), icoon: kaart.project(l.icoon) }));
      const knoppen = vast ? [] : [{ x: maat.b - 70, y: 0, b: 70, h: 114 }];
      // De kaart zet ze niet altijd in de volgorde van de pinnen.
      const elementen = [...el.querySelectorAll<HTMLElement>('[data-pin]')];
      const teksten = pinnen.map((p) => elementen.find((e) => e.dataset.pin === p.naam)!);
      // Bij het verlaten van de pagina kunnen de pinnen al weg zijn.
      if (teksten.includes(undefined!)) return;
      const schikMet = (kort: boolean) => {
        const punten = opKaart.map(({ x, y }, i) => {
          teksten[i].classList.toggle('routepin__label--kort', kort);
          return { x, y, b: teksten[i].offsetWidth, h: teksten[i].offsetHeight };
        });
        const labels = schikPassend(
          punten, opKaart.map(pinVak).concat(knoppen), maat,
          ritten.map(({ van, naar }): Lijn => [van.x, van.y, naar.x, naar.y]),
        );
        return { kort, punten, labels };
      };
      // Op een volle of kleine kaart alleen de namen; de nachten staan ook in de lijst.
      let indeling = schikMet(false);
      if (indeling.labels.includes(null)) indeling = schikMet(true);
      const { kort, punten, labels } = indeling;
      setPlekken(labels.map((plek, i) => ({
        plek, kort, eind: plek && lijnNaar(plek, punten[i].b, punten[i].h), schuif: [opKaart[i].x - echt[i].x, opKaart[i].y - echt[i].y],
      })));
      const vakken = labels.flatMap((plek, i) => {
        const { x, y, b, h } = punten[i];
        return plek ? { x: x + plek.dx - b / 2, y: y + plek.dy - h / 2, b, h } : [];
      });
      setSchuif(plaatsIconen(ritten, opKaart, vakken.concat(knoppen)));
    };
    schik();
    kaart.on('moveend', schik);
    // De letters kunnen later binnenkomen en zijn dan breder.
    let actief = true;
    void document.fonts.ready.then(() => actief && schik());
    return () => {
      actief = false;
      kaart.off('moveend', schik);
    };
  }, [kaart, pinnen, lijnen, vast]);

  return (
    <>
      <div ref={vak} className="wereld__kaart" />
      {mislukt && <p className="wereld__fout">De kaart werkt niet in deze browser. De route staat ook in de lijst.</p>}
      {kaart && (
        <>
          {lijnen.map((l, i) => schuif[i] && (
            <Punt key={i} kaart={kaart} lat={l.icoon[1]} lon={l.icoon[0]} schuif={schuif[i]!}>
              <span className="vervoerpunt" role="img" aria-label={VERVOERNAAM[l.vervoer]} title={VERVOERNAAM[l.vervoer]}>
                <VervoerIcoon vervoer={l.vervoer} />
              </span>
            </Punt>
          ))}
          {pinnen.map((p, i) => {
            const { plek, kort, eind, schuif: pinSchuif } = plekken[i] ?? {};
            return (
              <Punt key={p.naam} kaart={kaart} lat={p.lat} lon={p.lon} schuif={pinSchuif}>
                <span className="routepin" style={pinSchuif ? undefined : { visibility: 'hidden' }}>
                  {eind && <span className="speld__lijn" style={{ width: Math.hypot(eind.x, eind.y), rotate: `${Math.atan2(eind.y, eind.x)}rad` }} />}
                  {/* Met het toetsenbord is het label genoeg, als dat er staat. */}
                  <button
                    type="button"
                    className="routepin__nr"
                    aria-label={p.naam}
                    aria-haspopup="dialog"
                    title={plek ? undefined : p.naam}
                    tabIndex={plek ? -1 : undefined}
                    onClick={() => kies(p.naam)}
                  >
                    {p.nrs.join('·')}
                  </button>
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => kies(p.naam)}
                    data-pin={p.naam}
                    className={kort ? 'routepin__label routepin__label--kort' : 'routepin__label'}
                    style={plek ? { left: plek.dx, top: plek.dy } : { visibility: 'hidden' }}
                  >
                    <strong>{p.naam}</strong>
                    <small>{nachtenTekst(p.nachten)}</small>
                  </button>
                </span>
              </Punt>
            );
          })}
          {!vast && <Zoomknoppen kaart={kaart} />}
        </>
      )}
    </>
  );
}
