import { AttributionControl, Map as Kaart } from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Locatie, Plaats } from '../data/types';
import { NIVEAU, type Label, type Plek } from '../lib/plaatsen';
import { usePlanner } from '../lib/planner';
import { euro } from '../lib/tekst';
import { Hart } from './Hart';
import { maakStijl, Punt, STIJL, Zoomknoppen } from './kaartbasis';

const AMSTERDAM = { lat: 52.37, lon: 4.9 };

const NIVEAU_PER_KLASSE: Record<string, number> = {
  country: NIVEAU.land, state: NIVEAU.streek, city: NIVEAU.stad, town: NIVEAU.stad,
};

function Speld({ kaart, plaats, klein }: { kaart: Kaart; plaats: Plaats | Locatie; klein?: boolean }) {
  const { stemmen } = usePlanner();
  const totaal = 'totaal' in plaats ? euro(plaats.totaal) : null;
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
    <Punt kaart={kaart} lat={plaats.lat} lon={plaats.lon} anker="bottom">
      <Link to={`/locatie/${plaats.id}`} className="speld">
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
  opKlik: (lat: number, lon: number, niveau: number, label?: Label) => void;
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
      const naamBij = (marge: number) =>
        k
          .queryRenderedFeatures([[x - marge, y - marge], [x + marge, y + marge]])
          .find((f) => f.sourceLayer === 'place' && f.geometry.type === 'Point' && f.properties.class !== 'continent');
      const naam = naamBij(4) ?? naamBij(14);
      if (naam?.geometry.type === 'Point') {
        const [lon, lat] = naam.geometry.coordinates;
        const { class: klasse, ...p } = naam.properties;
        const tekst: unknown = p['name:nl'] ?? p['name:latin'] ?? p.name;
        // OpenFreeMap maakt het kenmerk van het OSM-nummer met een 1 (punt) erachter.
        const id = Number(naam.id);
        const label =
          klasse !== 'country' && klasse !== 'state' && typeof tekst === 'string' && id % 10 === 1
            ? { id: `n${Math.floor(id / 10)}`, naam: tekst, lat, lon }
            : undefined;
        return klik.current(lat, lon, NIVEAU_PER_KLASSE[klasse] ?? NIVEAU.dorp, label);
      }
      const { lat, lng } = e.lngLat.wrap();
      // Losse plaatsen zijn pas te zien als je inzoomt; daarvoor bedoel je het land.
      const zoom = k.getZoom();
      klik.current(lat, lng, zoom < 4 ? NIVEAU.land : zoom < 10 ? NIVEAU.stad : NIVEAU.dorp);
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
          {plaatsen.map((l) => <Speld key={l.id} kaart={kaart} plaats={l} klein={klein} />)}
          {plek && <Punt kaart={kaart} lat={plek.lat} lon={plek.lon}><span className="plek" /></Punt>}
          <Zoomknoppen kaart={kaart} />
        </>
      )}
    </>
  );
}
