export interface Vak { x: number; y: number; b: number; h: number }
/** Een plek op het scherm met de maat van het label dat erbij hoort. */
export interface Labelpunt { x: number; y: number; b: number; h: number }
/** Het midden van het label ten opzichte van het punt. */
export interface Labelplek { dx: number; dy: number }

const TUSSENRUIMTE = 4;
const AFSTANDEN = [14, 26, 40, 58, 80, 106, 136, 170, 210, 260];
const HOEKEN = 16;
const RONDEN = 8;

export const overlap = (a: Vak, b: Vak) =>
  Math.max(0, Math.min(a.x + a.b, b.x + b.b) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

const bevat = (v: Vak, { x, y }: Labelpunt) => x >= v.x && x <= v.x + v.b && y >= v.y && y <= v.y + v.h;

const ruim = (v: Vak): Vak => ({ x: v.x - TUSSENRUIMTE, y: v.y - TUSSENRUIMTE, b: v.b + 2 * TUSSENRUIMTE, h: v.h + 2 * TUSSENRUIMTE });

/** Waar het lijntje vanaf het punt het label raakt, ten opzichte van het punt. */
export function lijnNaar({ dx, dy }: Labelplek, b: number, h: number) {
  const klem = (midden: number, half: number) => Math.min(Math.max(0, midden - half), midden + half);
  return { x: klem(dx, b / 2), y: klem(dy, h / 2) };
}

export type Lijn = [x1: number, y1: number, x2: number, y2: number];

/** Of een lijn door een vak loopt (Liang-Barsky). */
function raakt([x1, y1, x2, y2]: Lijn, v: Vak) {
  let van = 0;
  let tot = 1;
  for (const [p, q] of [[x1 - x2, x1 - v.x], [x2 - x1, v.x + v.b - x1], [y1 - y2, y1 - v.y], [y2 - y1, v.y + v.h - y1]]) {
    if (p === 0) {
      if (q < 0) return false;
    } else if (p < 0) van = Math.max(van, q / p);
    else tot = Math.min(tot, q / p);
  }
  return van < tot;
}

/**
 * Zoekt voor elk label de dichtstbijzijnde vrije plek. Het liefst boven het punt, of er
 * middenop als `opPunt` waar is, en niet over de `routes`. Past het nergens, dan de plek met de minste overlap.
 */
export function schikLabels(punten: Labelpunt[], bezet: Vak[], kaart: { b: number; h: number }, opPunt = false, routes: Lijn[] = []): Labelplek[] {
  const vakVan = (p: Labelpunt, { dx, dy }: Labelplek): Vak => ({ x: p.x + dx - p.b / 2, y: p.y + dy - p.h / 2, b: p.b, h: p.h });
  const lijnVan = (p: Labelpunt, plek: Labelplek): Lijn => {
    const eind = lijnNaar(plek, p.b, p.h);
    return [p.x, p.y, p.x + eind.x, p.y + eind.y];
  };
  const opties = punten.map((p) => {
    const lijst: { plek: Labelplek; kosten: number }[] = opPunt ? [{ plek: { dx: 0, dy: 0 }, kosten: 0 }] : [];
    for (const afstand of AFSTANDEN) {
      for (let n = 0; n < HOEKEN; n++) {
        const hoek = (n / HOEKEN) * 2 * Math.PI; // 0 is recht boven
        lijst.push({
          plek: { dx: Math.sin(hoek) * (p.b / 2 + afstand), dy: -Math.cos(hoek) * (p.h / 2 + afstand) },
          kosten: afstand + (1 - Math.cos(hoek)) * 4,
        });
      }
    }
    // Wat niet van de andere labels afhangt, hoeft maar één keer uitgerekend.
    const inBeeld = p.x >= 0 && p.x <= kaart.b && p.y >= 0 && p.y <= kaart.h;
    for (const optie of lijst) {
      const vak = vakVan(p, optie.plek);
      const lijn = lijnVan(p, optie.plek);
      for (const r of routes) if (raakt(r, vak)) optie.kosten += 25;
      for (const v of bezet) {
        const o = overlap(vak, v);
        if (o) optie.kosten += 300 + o / 10;
        if (!bevat(v, p) && raakt(lijn, v)) optie.kosten += 300;
      }
      for (const q of punten) if (q !== p && raakt([q.x - 3, q.y, q.x + 3, q.y], vak)) optie.kosten += 300;
      const buiten = p.b * p.h - overlap(vak, { x: 0, y: 0, b: kaart.b, h: kaart.h });
      if (inBeeld && buiten > 1) optie.kosten += 300 + buiten / 5;
    }
    return lijst.sort((a, b) => a.kosten - b.kosten);
  });

  const plekken: Labelplek[] = [];
  const volgorde = punten.map((_, i) => i).sort((a, b) => punten[a].y - punten[b].y || punten[a].x - punten[b].x);
  // Na de eerste ronde mag elk label nog verhuizen, nu de plek van de andere bekend is.
  for (let ronde = 0; ronde < RONDEN; ronde++) {
    let verhuisd = false;
    for (const i of volgorde) {
      const p = punten[i];
      const andere = volgorde.filter((j) => j !== i && plekken[j]);
      const vakken = andere.map((j) => vakVan(punten[j], plekken[j]));
      const lijnen = andere.map((j) => lijnVan(punten[j], plekken[j]));
      let beste = { plek: opties[i][0].plek, kosten: Infinity };
      for (const { plek, kosten: basis } of opties[i]) {
        if (basis >= beste.kosten) break;
        const vak = vakVan(p, plek);
        const lijn = lijnVan(p, plek);
        let kosten = basis;
        for (const v of vakken) {
          const o = overlap(ruim(vak), v);
          if (o) kosten += 2000 + o;
          if (raakt(lijn, v)) kosten += 500;
        }
        for (const l of lijnen) if (raakt(l, vak)) kosten += 500;
        if (kosten < beste.kosten) beste = { plek, kosten };
      }
      if (plekken[i] !== beste.plek) verhuisd = true;
      plekken[i] = beste.plek;
    }
    if (!verhuisd) break;
  }
  return plekken;
}

/** Een langer lijntje is niet meer te volgen. */
const MAX_LIJN = 90;

/** Hoeveel er mis is met een label: andere labels of vakken eronder, buiten beeld, of een lang lijntje. */
function fouten(i: number, punten: Labelpunt[], plekken: Labelplek[], bezet: Vak[], kaart: { b: number; h: number }) {
  const vakken = punten.map((p, j) => ({ x: p.x + plekken[j].dx - p.b / 2, y: p.y + plekken[j].dy - p.h / 2, b: p.b, h: p.h }));
  const { b, h, x, y } = punten[i];
  const eind = lijnNaar(plekken[i], b, h);
  const door = (v: Vak) => raakt([x, y, x + eind.x, y + eind.y], v);
  return vakken.filter((v, j) => j !== i && (overlap(vakken[i], v) > 1 || door(v))).length +
    bezet.filter((v) => overlap(vakken[i], v) > 1 || (!bevat(v, punten[i]) && door(v))).length +
    (overlap(vakken[i], { x: 0, y: 0, ...kaart }) < b * h - 1 ? 1 : 0) +
    (Math.hypot(eind.x, eind.y) > MAX_LIJN ? 1 : 0);
}

/**
 * Als schikLabels, maar zonder overlap: past het niet, dan vallen labels weg (null),
 * te beginnen bij het label dat het meest in de weg staat.
 */
export function schikPassend(punten: Labelpunt[], bezet: Vak[], kaart: { b: number; h: number }, routes: Lijn[]): (Labelplek | null)[] {
  let over = punten.map((_, i) => i);
  for (;;) {
    const zichtbaar = over.map((i) => punten[i]);
    const plekken = schikLabels(zichtbaar, bezet, kaart, false, routes);
    const mis = zichtbaar.map((_, n) => fouten(n, zichtbaar, plekken, bezet, kaart));
    const ergste = Math.max(0, ...mis);
    if (!ergste) return punten.map((_, i) => (over.includes(i) ? plekken[over.indexOf(i)] : null));
    const weg = mis.lastIndexOf(ergste);
    over = over.filter((_, n) => n !== weg);
  }
}
