import { AttributionControl, LngLatBounds, Map as Kaart, type GeoJSONSource } from 'maplibre-gl';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Stop } from '../data/types';
import { kiesKanten, maakLijnen, maakPinnen, plaatsIconen, type Kant } from '../lib/route';
import { dagenTekst } from '../lib/tekst';
import { maakStijl, Punt, STIJL, Zoomknoppen } from './kaartbasis';
import { VervoerIcoon, VERVOERNAAM } from './Vervoer';

export interface RoutekaartProps {
  stops: Stop[];
  /** Een vast plaatje, zonder slepen en zoomen. */
  vast?: boolean;
}

/** De stops van een reis, verbonden met lijnen waarop het vervoer staat. */
export default function Routekaart({ stops, vast }: RoutekaartProps) {
  const vak = useRef<HTMLDivElement>(null);
  const [kaart, setKaart] = useState<Kaart | null>(null);
  const [stijlKlaar, setStijlKlaar] = useState(false);
  const [mislukt, setMislukt] = useState(false);
  const [kanten, setKanten] = useState<Kant[]>([]);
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
  const plekken = pinnen.map((p) => `${p.lon},${p.lat}`).sort().join(' ');
  useEffect(() => {
    if (!kaart) return;
    const inBeeld = () => {
      const rand = new LngLatBounds();
      for (const plek of plekken.split(' ')) rand.extend(plek.split(',').map(Number) as [number, number]);
      const { clientWidth: b, clientHeight: h } = kaart.getContainer();
      kaart.fitBounds(rand, { maxZoom: 9, padding: { top: h * 0.16, bottom: h * 0.2, left: b * 0.16, right: b * 0.16 }, animate: false });
    };
    inBeeld();
    kaart.on('resize', inBeeld);
    return () => {
      kaart.off('resize', inBeeld);
    };
  }, [kaart, plekken]);

  useEffect(() => {
    if (!kaart) return;
    const schik = () => {
      const { clientWidth: b, clientHeight: h } = kaart.getContainer();
      const opKaart = pinnen.map((p) => {
        const { x, y } = kaart.project([p.lon, p.lat]);
        return { x, y, nrs: p.nrs.length, breedte: Math.max(p.naam.length * 8.5, 60) + 20 };
      });
      const knoppen = vast ? [] : [{ x: b - 70, y: 0, b: 70, h: 114 }];
      const labels = kiesKanten(opKaart, { b, h }, knoppen);
      setKanten(labels.map((l) => l.kant));
      setSchuif(
        plaatsIconen(
          lijnen.map((l) => ({ van: kaart.project(l.van), naar: kaart.project(l.naar), icoon: kaart.project(l.icoon) })),
          opKaart,
          labels.map((l) => l.vak).concat(knoppen),
        ),
      );
    };
    schik();
    kaart.on('moveend', schik);
    return () => {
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
          {pinnen.map((p, i) => (
            <Punt key={p.naam} kaart={kaart} lat={p.lat} lon={p.lon}>
              <span className={`routepin routepin--${kanten[i] ?? 'rechts'}`}>
                <b>{p.nrs.join('·')}</b>
                <span>
                  <strong>{p.naam}</strong>
                  <small>{dagenTekst(p.dagen)}</small>
                </span>
              </span>
            </Punt>
          ))}
          {!vast && <Zoomknoppen kaart={kaart} />}
        </>
      )}
    </>
  );
}
