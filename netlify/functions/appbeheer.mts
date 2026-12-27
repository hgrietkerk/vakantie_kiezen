import type { Config, Context } from '@netlify/functions';
import { leesAppWijziging, type AppAntwoord } from '../../src/lib/appbeheer';
import { actief, EERSTE_GEZIN, isBeheerder } from '../../src/lib/gezinnen';
import { alleGezinnen, leesToegang } from '../lib/gezinnen.mts';
import { algemeneOpslag, bewaarLimiet, eigenSleutel, gezinsopslag, leesBetaalwijze, leesLimieten, leesVerbruik } from '../lib/opslag.mts';
import { beheerdernaam, isAangemeld, maakPin, meldAan } from '../lib/pincode.mts';

const json = (inhoud: unknown, status = 200) => Response.json(inhoud, { status, headers: { 'cache-control': 'no-store' } });
const weiger = (fout: string, status: number) => json({ fout }, status);

/** Het beheer van de app: alleen vanuit het eerste gezin, en met de pincode. */
export default async (req: Request, context: Context) => {
  const gezin = await leesToegang(req, context);
  if (!gezin) return weiger('Gezinscode nodig', 401);
  if (gezin.id !== EERSTE_GEZIN) return weiger('Alleen voor de beheerder', 403);
  const store = gezinsopslag(context);
  const aangemeld = await isAangemeld(req, store);

  if (req.method === 'GET') {
    const naam = await beheerdernaam(store);
    if (naam === null) return json({ stand: 'nieuw', naam: actief(gezin)[0].naam || 'Beheerder' } satisfies AppAntwoord);
    if (!aangemeld) return json({ stand: 'pin', naam } satisfies AppAntwoord);
    const [betaalwijze, limieten, eigen, netlify, gezinnen] = await Promise.all([
      leesBetaalwijze(context), leesLimieten(context), leesVerbruik('eigen'), leesVerbruik('netlify'), alleGezinnen(context),
    ]);
    const gegevens = { betaalwijze, eigenSleutel: !!eigenSleutel(), limieten, verbruik: { eigen, netlify }, gezinnen };
    return json({ stand: 'open', naam, gegevens } satisfies AppAntwoord);
  }

  const w = leesAppWijziging(await req.json().catch(() => null));
  if (!w) return weiger('Ongeldige wijziging', 400);
  if (w.soort === 'pinNieuw') {
    if (!isBeheerder(gezin, req.headers.get('x-lid'))) return weiger('Alleen voor de beheerder', 403);
    const bewijs = await maakPin(store, actief(gezin)[0].naam || 'Beheerder', w.pin);
    return bewijs ? json({ bewijs }) : weiger('Er is al een pincode', 409);
  }
  if (w.soort === 'aanmelden' || w.soort === 'pinWijzig') {
    if (w.soort === 'pinWijzig' && !aangemeld) return weiger('Eerst aanmelden', 403);
    const uit = await meldAan(store, w.pin, w.soort === 'pinWijzig' ? w.nieuw : undefined);
    if (uit === 'dicht') return weiger('Te vaak geprobeerd', 429);
    return uit === 'fout' ? weiger('Pincode klopt niet', 422) : json(uit);
  }
  if (!aangemeld) return weiger('Eerst aanmelden', 403);
  if (w.soort === 'betaalwijze') await algemeneOpslag(context).setJSON('betaalwijze', w.betaalwijze);
  else await bewaarLimiet(context, w.betaalwijze, w.limiet);
  return json({});
};

export const config: Config = { path: '/api/appbeheer', method: ['GET', 'POST'] };
