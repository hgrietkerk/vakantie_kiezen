import { AttributionControl, Map as Kaart, Marker, setWorkerUrl, type StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import werker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import type { Locatie, Plaats } from '../data/types';
import { LOCATIES } from '../data/voorbeeld';
import { NIVEAU, type Plek } from '../lib/plaatsen';
import { usePlanner } from '../lib/planner';
import { euro } from '../lib/tekst';
import { Hart } from './Hart';

setWorkerUrl(werker);

const STIJL = 'https://tiles.openfreemap.org/styles/liberty';
const AMSTERDAM = { lat: 52.37, lon: 4.9 };

/** De zee in de kleur van de app, Nederlandse namen, en geen winkels, haltes en wegnummers. */
function maakStijl(_: StyleSpecification | undefined, stijl: StyleSpecification): StyleSpecification {
  return {
    ...stijl,
    layers: stijl.layers
      .filter((l) => !/^(poi|highway-shield|road_shield)/.test(l.id))
      .map((l) =>
        l.id === 'water' && l.type === 'fill' ? { ...l, paint: { ...l.paint, 'fill-color': '#c6dfeb' } }
        : l.type === 'symbol' && ['place', 'water_name'].includes(l['source-layer'] ?? '')
          ? { ...l, layout: { ...l.layout, 'text-field': ['coalesce', ['get', 'name:nl'], ['get', 'name:latin'], ['get', 'name']] } }
          : l,
      ),
  };
}

const NIVEAU_PER_KLASSE: Record<string, number> = {
  country: NIVEAU.land, state: NIVEAU.streek, city: NIVEAU.stad, town: NIVEAU.stad,
};

interface PuntProps {
  kaart: Kaart;
  lat: number;
  lon: number;
  anker?: 'center' | 'bottom' | 'top' | 'right';
  children: ReactNode;
}

/** Zet React-inhoud op een punt van de kaart. */
function Punt({ kaart, lat, lon, anker = 'center', children }: PuntProps) {
  const [element] = useState(() => document.createElement('div'));
  useEffect(() => {
    const punt = new Marker({ element, anchor: anker }).setLngLat([lon, lat]).addTo(kaart);
    // MapLibre maakt er een knop met Engelse naam van; de inhoud is zelf al een link.
    for (const a of ['role', 'aria-label', 'tabindex']) element.removeAttribute(a);
    return () => {
      punt.remove();
    };
  }, [kaart, element, lat, lon, anker]);
  return createPortal(children, element);
}

function Speld({ kaart, plaats, klein }: { kaart: Kaart; plaats: Plaats | Locatie; klein?: boolean }) {
  const { stemmen } = usePlanner();
  const totaal = 'totaal' in plaats ? euro(plaats.totaal) : null;
  const onder = 'onder' in plaats && plaats.onder;
  if (klein) {
    return (
      <Punt kaart={kaart} lat={plaats.lat} lon={plaats.lon}>
        <Link to={`/locatie/${plaats.id}`} className="speldje" aria-label={totaal ? `${plaats.naam}, ${totaal}` : plaats.naam}>
          <span>{totaal ?? plaats.naam}</span>
        </Link>
      </Punt>
    );
  }
  return (
    <Punt kaart={kaart} lat={plaats.lat} lon={plaats.lon} anker={onder ? 'top' : 'bottom'}>
      <Link to={`/locatie/${plaats.id}`} className={onder ? 'speld speld--onder' : 'speld'}>
        <span className="speld__label">
          <strong>{plaats.naam}</strong>
          <span className="speld__regel">
            {totaal && <span>{totaal}</span>}
            <Hart vol maat={12} />
            <span aria-label="stemmen">{stemmen[plaats.id].length}</span>
          </span>
        </span>
        <span className="speld__lijn" />
      </Link>
    </Punt>
  );
}

export interface KaartProps {
  /** Compacte kaart voor de telefoon. */
  klein?: boolean;
  /** De plek die nu gekozen is; de kaart gaat ernaartoe als `volg` waar is. */
  plek: Plek | null;
  volg: boolean;
  /** `ruim`: er is op een land geklikt terwijl losse plaatsen nog niet te zien zijn. */
  opKlik: (lat: number, lon: number, niveau: number, ruim: boolean) => void;
}

export default function Wereldkaart({ klein, plek, volg, opKlik }: KaartProps) {
  const { plaatsen } = usePlanner();
  const vak = useRef<HTMLDivElement>(null);
  const [kaart, setKaart] = useState<Kaart | null>(null);
  const [mislukt, setMislukt] = useState(false);
  const klik = useRef(opKlik);
  useEffect(() => {
    klik.current = opKlik;
  }, [opKlik]);

  useEffect(() => {
    const el = vak.current!;
    // De hele wereld past precies in de breedte, zoals in het ontwerp.
    const heleWereld = () => Math.log2(Math.max(el.clientWidth, 960) / 512);
    const minZoom = () => (klein ? 0 : heleWereld());
    let k: Kaart;
    try {
      k = new Kaart({
        container: el,
        center: klein ? [67, 6.5] : [11.2, 22.5],
        zoom: klein ? 0.97 : heleWereld(),
        minZoom: minZoom(),
        maxZoom: 16,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        attributionControl: false,
        locale: { 'Map.Title': 'Wereldkaart' },
      });
    } catch (e) {
      console.error(e);
      setMislukt(true);
      return;
    }
    k.setStyle(STIJL, { transformStyle: maakStijl });
    k.touchZoomRotate.disableRotation();
    k.keyboard.disableRotation();
    k.addControl(new AttributionControl({ compact: klein }), 'bottom-left');
    k.on('resize', () => k.setMinZoom(minZoom()));
    k.on('click', (e) => {
      if (e.originalEvent.target !== k.getCanvas()) return; // een speld
      // Klik je op een plaatsnaam, dan bedoel je die plaats en niet het punt onder de letters.
      const { x, y } = e.point;
      const naam = k
        .queryRenderedFeatures([[x - 4, y - 4], [x + 4, y + 4]])
        .find((f) => f.sourceLayer === 'place' && f.geometry.type === 'Point' && f.properties.class !== 'continent');
      if (naam?.geometry.type === 'Point') {
        const [lon, lat] = naam.geometry.coordinates;
        return klik.current(lat, lon, NIVEAU_PER_KLASSE[naam.properties.class] ?? NIVEAU.dorp, false);
      }
      const { lat, lng } = e.lngLat.wrap();
      klik.current(lat, lng, k.getZoom() < 10 ? NIVEAU.stad : NIVEAU.dorp, k.getZoom() < 4);
    });
    // Helemaal uitgezoomd scrolt het muiswiel de pagina, anders kom je niet bij de lijst eronder.
    const wiel = (e: WheelEvent) => {
      const uitgezoomd = k.getZoom() <= k.getMinZoom() + 0.01;
      if (uitgezoomd && !e.ctrlKey && (e.deltaY > 0 || window.scrollY > 0)) e.stopPropagation();
    };
    el.addEventListener('wheel', wiel, { capture: true });
    setKaart(k);
    return () => {
      el.removeEventListener('wheel', wiel, { capture: true });
      k.remove();
      setKaart(null);
    };
  }, [klein]);

  useEffect(() => {
    if (!kaart || !plek || !volg) return;
    kaart.fitBounds(plek.vak, { maxZoom: 11, padding: klein ? 30 : { left: 380, right: 60, top: 60, bottom: 60 } });
  }, [kaart, klein, plek, volg]);

  return (
    <>
      <div ref={vak} className="wereld__kaart" />
      {mislukt && <p className="wereld__fout">De kaart werkt niet in deze browser. Zoeken op naam kan wel.</p>}
      {kaart && (
        <>
          {!klein && (
            <Punt kaart={kaart} {...AMSTERDAM} anker="right">
              <span className="thuis"><span>Amsterdam</span><i /></span>
            </Punt>
          )}
          {[...LOCATIES, ...plaatsen].map((l) => <Speld key={l.id} kaart={kaart} plaats={l} klein={klein} />)}
          {plek && <Punt kaart={kaart} lat={plek.lat} lon={plek.lon}><span className="plek" /></Punt>}
          <div className="zoom">
            <button type="button" aria-label="Inzoomen" onClick={() => kaart.zoomIn()}>+</button>
            <button type="button" aria-label="Uitzoomen" onClick={() => kaart.zoomOut()}>−</button>
          </div>
        </>
      )}
    </>
  );
}
