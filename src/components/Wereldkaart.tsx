import { AttributionControl, Map as Kaart } from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';
import type { Locatie, Plaats } from '../data/types';
import { kaderVan, type Gebied } from '../lib/gebied';
import { lijnNaar, schikLabels, type Labelplek, type Vak } from '../lib/labels';
import { Link } from '../lib/nav';
import { NIVEAU, type Label, type Plek } from '../lib/plaatsen';
import { usePlanner } from '../lib/planner';
import { euro } from '../lib/tekst';
import { Hart } from './Hart';
import { maakStijl, Punt, STIJL, stijlMetThuis, Zoomknoppen } from './kaartbasis';

const AMSTERDAM = { lat: 52.37, lon: 4.9 };

const NIVEAU_PER_KLASSE: Record<string, number> = {
  country: NIVEAU.land, state: NIVEAU.streek, city: NIVEAU.stad, town: NIVEAU.stad,
};

interface SpeldProps {
  kaart: Kaart;
  plaats: Plaats | Locatie;
  klein?: boolean;
  /** Waar het label staat; ontbreekt tot de kaart is ingedeeld. */
  plek?: Labelplek & { b: number; h: number };
}

/** Een punt op de kaart met een label ernaast, verbonden met een lijntje. */
function Speld({ kaart, plaats, klein, plek }: SpeldProps) {
  const { stemmen } = usePlanner();
  const totaal = 'totaal' in plaats ? euro(plaats.totaal) : null;
  const eind = plek && lijnNaar(plek, plek.b, plek.h);
  return (
    <Punt kaart={kaart} lat={plaats.lat} lon={plaats.lon}>
      <span className="speld" data-plaats={plaats.id} style={plek ? undefined : { visibility: 'hidden' }}>
        {eind && (
          <>
            <span className="speld__lijn" style={{ width: Math.hypot(eind.x, eind.y), rotate: `${Math.atan2(eind.y, eind.x)}rad` }} />
            <span className="speld__punt" />
          </>
        )}
        <Link
          to={`/locatie/${plaats.id}`}
          className={klein ? 'speldje' : 'speld__link'}
          style={{ left: plek?.dx, top: plek?.dy }}
          aria-label={klein && totaal ? `${plaats.naam}, ${totaal}` : undefined}
        >
          {klein ? (
            <span className="speldje__label">{totaal ?? plaats.naam}</span>
          ) : (
            <span className="speld__label">
              <strong>{plaats.naam}</strong>
              <span className="speld__regel">
                {totaal && <span>{totaal}</span>}
                <Hart vol maat={12} />
                <span aria-label="stemmen">{stemmen[plaats.id].length}</span>
              </span>
            </span>
          )}
        </Link>
      </span>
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
  const { vakantie, plaatsen, stemmen } = usePlanner();
  const vak = useRef<HTMLDivElement>(null);
  const [kaart, setKaart] = useState<Kaart | null>(null);
  const [mislukt, setMislukt] = useState(false);
  const [plekken, setPlekken] = useState<Record<string, SpeldProps['plek']>>({});
  const klik = useRef(opKlik);
  useEffect(() => {
    klik.current = opKlik;
  }, [opKlik]);

  // Als tekst, zodat verversen de kaart niet opnieuw opbouwt.
  const gebied = JSON.stringify(vakantie.gebied);

  useEffect(() => {
    const kader = kaderVan(JSON.parse(gebied) as Gebied);
    const el = vak.current!;
    // De hele wereld past precies in de breedte, zoals in het ontwerp.
    const heleWereld = () => Math.log2(Math.max(el.clientWidth, 960) / 512);
    const marge = klein ? 12 : 0;
    // Heeft de vakantie een gebied, dan kun je nog één stap verder uitzoomen dan dat gebied.
    const minZoom = () => {
      const zoom = klein || !kader ? undefined : k?.cameraForBounds(kader, { padding: marge })?.zoom;
      return klein ? 0 : zoom === undefined ? heleWereld() : Math.max(heleWereld(), zoom - 1);
    };
    let k: Kaart | undefined;
    try {
      k = new Kaart({
        container: el,
        center: klein ? [67, 6.5] : [11.2, 22.5],
        zoom: klein ? 0.97 : heleWereld(),
        ...(kader && { bounds: kader, fitBoundsOptions: { padding: marge } }),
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
    k.setMinZoom(minZoom());
    k.setStyle(STIJL, { transformStyle: klein ? maakStijl : stijlMetThuis });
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
  }, [klein, gebied]);

  useEffect(() => {
    if (!kaart || !plek || !volg) return;
    kaart.fitBounds(plek.vak, { maxZoom: 11, padding: klein ? 30 : { left: 380, right: 60, top: 60, bottom: 60 } });
  }, [kaart, klein, plek, volg]);

  // Na elke beweging en elke andere prijs of stem passen de labels misschien anders.
  useEffect(() => {
    if (!kaart) return;
    const schik = () => {
      const el = kaart.getContainer();
      const rand = el.getBoundingClientRect();
      const vakVan = (e: Element): Vak => {
        const { left, top, width, height } = e.getBoundingClientRect();
        return { x: left - rand.left, y: top - rand.top, b: width, h: height };
      };
      const spelden = [...el.querySelectorAll<HTMLElement>('[data-plaats]')].map((speld) => {
        const { x, y } = vakVan(speld);
        const { b, h } = vakVan(speld.querySelector('.speld__label, .speldje__label')!);
        return { id: speld.dataset.plaats!, x, y, b, h };
      });
      const bezet = [...el.parentElement!.querySelectorAll('.thuis > span, .zoom, .zoek__regel')].map(vakVan);
      const plek = schikLabels(spelden, bezet, { b: rand.width, h: rand.height }, klein);
      setPlekken(Object.fromEntries(spelden.map(({ id, b, h }, i) => [id, { ...plek[i], b, h }])));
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
  }, [kaart, klein, plaatsen, stemmen]);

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
          {plaatsen.map((l) => <Speld key={l.id} kaart={kaart} plaats={l} klein={klein} plek={plekken[l.id]} />)}
          {plek && <Punt kaart={kaart} lat={plek.lat} lon={plek.lon}><span className="plek" /></Punt>}
          <Zoomknoppen kaart={kaart} />
        </>
      )}
    </>
  );
}
