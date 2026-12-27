import { Marker, setWorkerUrl, type Map as Kaart, type ExpressionSpecification, type StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import werker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

// Wat de wereldkaart en de routekaart delen.

setWorkerUrl(werker);

export const STIJL = 'https://tiles.openfreemap.org/styles/liberty';

const NAAM: ExpressionSpecification = ['coalesce', ['get', 'name:nl'], ['get', 'name:latin'], ['get', 'name']];

/** Voor een kaart waar Amsterdam al een eigen label heeft. */
export const stijlMetThuis = (_: StyleSpecification | undefined, stijl: StyleSpecification) =>
  maakStijl(_, stijl, ['case', ['==', ['get', 'name'], 'Amsterdam'], '', NAAM]);

/** De zee in de kleur van de app, Nederlandse namen, en geen winkels, haltes en wegnummers. */
export function maakStijl(_: StyleSpecification | undefined, stijl: StyleSpecification, naam = NAAM): StyleSpecification {
  return {
    ...stijl,
    layers: stijl.layers
      .filter((l) => !/^(poi|highway-shield|road_shield)/.test(l.id))
      .map((l) =>
        l.id === 'water' && l.type === 'fill' ? { ...l, paint: { ...l.paint, 'fill-color': '#c6dfeb' } }
        : l.type === 'symbol' && ['place', 'water_name'].includes(l['source-layer'] ?? '')
          ? { ...l, layout: { ...l.layout, 'text-field': naam } }
          : l,
      ),
  };
}

interface PuntProps {
  kaart: Kaart;
  lat: number;
  lon: number;
  anker?: 'center' | 'bottom' | 'top' | 'right';
  /** Verschuiving in pixels. */
  schuif?: [number, number];
  children: ReactNode;
}

/** Zet React-inhoud op een punt van de kaart. */
export function Punt({ kaart, lat, lon, anker = 'center', schuif: [x, y] = [0, 0], children }: PuntProps) {
  const [element] = useState(() => document.createElement('div'));
  useEffect(() => {
    const punt = new Marker({ element, anchor: anker, offset: [x, y] }).setLngLat([lon, lat]).addTo(kaart);
    // MapLibre maakt er een knop met Engelse naam van; de inhoud is zelf al een link.
    for (const a of ['role', 'aria-label', 'tabindex']) element.removeAttribute(a);
    return () => {
      punt.remove();
    };
  }, [kaart, element, lat, lon, anker, x, y]);
  return createPortal(children, element);
}

export function Zoomknoppen({ kaart }: { kaart: Kaart }) {
  return (
    <div className="zoom">
      <button type="button" aria-label="Inzoomen" onClick={() => kaart.zoomIn()}>+</button>
      <button type="button" aria-label="Uitzoomen" onClick={() => kaart.zoomOut()}>−</button>
    </div>
  );
}
