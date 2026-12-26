export interface Vak { x: number; y: number; b: number; h: number }
/** Een plek op het scherm met de maat van het label dat erbij hoort. */
export interface Labelpunt { x: number; y: number; b: number; h: number }
/** Het midden van het label ten opzichte van het punt. */
export interface Labelplek { dx: number; dy: number }

const TUSSENRUIMTE = 6;
const AFSTANDEN = [14, 26, 40, 58, 80, 106, 136, 170, 210, 260];
const HOEKEN = 16;

const overlap = (a: Vak, b: Vak) =>
  Math.max(0, Math.min(a.x + a.b, b.x + b.b) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

const ruim = (v: Vak): Vak => ({ x: v.x - TUSSENRUIMTE, y: v.y - TUSSENRUIMTE, b: v.b + 2 * TUSSENRUIMTE, h: v.h + 2 * TUSSENRUIMTE });

/** Waar het lijntje vanaf het punt het label raakt, ten opzichte van het punt. */
export function lijnNaar({ dx, dy }: Labelplek, b: number, h: number) {
  const klem = (midden: number, half: number) => Math.min(Math.max(0, midden - half), midden + half);
  return { x: klem(dx, b / 2), y: klem(dy, h / 2) };
}

type Lijn = [x1: number, y1: number, x2: number, y2: number];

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
 * middenop als `opPunt` waar is. Past het nergens, dan de plek met de minste overlap.
 */
export function schikLabels(punten: Labelpunt[], bezet: Vak[], kaart: { b: number; h: number }, opPunt = false): Labelplek[] {
  const plekken: Labelplek[] = [];
  const vakken: Vak[] = [];
  const lijnen: Lijn[] = [];
  const volgorde = punten.map((_, i) => i).sort((a, b) => punten[a].y - punten[b].y || punten[a].x - punten[b].x);

  for (const i of volgorde) {
    const p = punten[i];
    const inBeeld = p.x >= 0 && p.x <= kaart.b && p.y >= 0 && p.y <= kaart.h;
    const opties: { plek: Labelplek; kosten: number }[] = opPunt ? [{ plek: { dx: 0, dy: 0 }, kosten: 0 }] : [];
    for (const afstand of AFSTANDEN) {
      for (let n = 0; n < HOEKEN; n++) {
        const hoek = (n / HOEKEN) * 2 * Math.PI; // 0 is recht boven
        opties.push({
          plek: { dx: Math.sin(hoek) * (p.b / 2 + afstand), dy: -Math.cos(hoek) * (p.h / 2 + afstand) },
          kosten: afstand + (1 - Math.cos(hoek)) * 4,
        });
      }
    }
    let beste = { plek: opties[0].plek, kosten: Infinity };
    for (const { plek, kosten: basis } of opties) {
      if (basis >= beste.kosten) continue;
      const vak = { x: p.x + plek.dx - p.b / 2, y: p.y + plek.dy - p.h / 2, b: p.b, h: p.h };
      const eind = lijnNaar(plek, p.b, p.h);
      const lijn: Lijn = [p.x, p.y, p.x + eind.x, p.y + eind.y];
      let kosten = basis;
      for (const v of vakken) {
        const o = overlap(ruim(vak), v);
        if (o) kosten += 2000 + o;
        if (raakt(lijn, v)) kosten += 500;
      }
      for (const l of lijnen) if (raakt(l, vak)) kosten += 500;
      for (const v of bezet) {
        const o = overlap(vak, v);
        if (o) kosten += 300 + o / 10;
      }
      punten.forEach((q, j) => {
        if (j !== i && raakt([q.x - 3, q.y, q.x + 3, q.y], vak)) kosten += 300;
      });
      if (inBeeld) kosten += (p.b * p.h - overlap(vak, { x: 0, y: 0, b: kaart.b, h: kaart.h })) / 5;
      if (kosten < beste.kosten) beste = { plek, kosten };
    }
    const { dx, dy } = beste.plek;
    const eind = lijnNaar(beste.plek, p.b, p.h);
    plekken[i] = beste.plek;
    vakken.push({ x: p.x + dx - p.b / 2, y: p.y + dy - p.h / 2, b: p.b, h: p.h });
    lijnen.push([p.x, p.y, p.x + eind.x, p.y + eind.y]);
  }
  return plekken;
}
