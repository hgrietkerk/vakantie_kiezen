import type { Store } from '@netlify/blobs';

/** Staat in de store zodra het overzetten klaar is. */
export const OVERGEZET = 'overgezet';

/**
 * Eenmalig: neemt de plaatsen die op de testversie zijn toegevoegd over, met hun uitslag
 * en stemmen. Vult alleen aan; wat al in `doel` staat, blijft zoals het is.
 */
export async function zetOver(bron: Store, doel: Store) {
  const { blobs } = await bron.list();
  const sleutels = blobs.map((b) => b.key);
  const plaatsen = new Set(sleutels.filter((s) => s.startsWith('plaatsen/')).map((s) => s.split('/')[1]));
  const mee = sleutels.filter((s) => {
    const [soort, id] = s.split('/');
    return ['plaatsen', 'uitslagen', 'stemmen'].includes(soort) && plaatsen.has(id);
  });
  const nieuw = await Promise.all(
    mee.map(async (sleutel) => {
      const waarde: unknown = await bron.get(sleutel, { type: 'json' });
      if (waarde === null) return false;
      return (await doel.setJSON(sleutel, waarde, { onlyIfNew: true })).modified;
    }),
  );
  await doel.setJSON(OVERGEZET, new Date().toISOString());
  console.log('Overgezet', JSON.stringify(mee.filter((_, i) => nieuw[i])), 'bestond al:', nieuw.filter((n) => !n).length);
}
