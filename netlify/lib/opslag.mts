import { getStore, type Store } from '@netlify/blobs';
import type { Context } from '@netlify/functions';
import type { Betaalwijze } from '../../src/lib/opslag';

/** Productie en previews krijgen elk een eigen store, zodat testen geen echte keuzes raakt. */
export function opslag(context: Context): Store {
  const omgeving = context.deploy?.context ?? 'dev';
  const name = omgeving === 'production' ? 'vakantieplanner' : `vakantieplanner-${omgeving.replace(/[^\w-]/g, '-')}`.slice(0, 64);
  return getStore({ name, consistency: 'strong' });
}

/** De eigen sleutel heet bewust geen ANTHROPIC_API_KEY: dan zet Netlify de AI Gateway uit. */
export const eigenSleutel = () => Netlify.env.get('CLAUDE_API_KEY') || undefined;

/** Zonder keuze gaat het uitzoeken met de eigen sleutel, als die er is. */
export async function leesBetaalwijze(store: Store): Promise<Betaalwijze> {
  if (!eigenSleutel()) return 'netlify';
  return (await store.get('betaalwijze', { type: 'json' })) === 'netlify' ? 'netlify' : 'eigen';
}

/** Zoveel plaatsen mag het gezin per betaalwijze laten uitzoeken. Elke keer kost geld. */
const MAX_PER_DAG = 10;
const MAX_PER_MAAND = 25;

/**
 * Reserveert een beurt en geeft null, of zegt welk maximum is bereikt. De teller geldt
 * voor alle omgevingen samen, want ze delen hetzelfde tegoed, en apart per betaalwijze.
 */
export async function neemBeurt(betaalwijze: Betaalwijze): Promise<'dag' | 'maand' | null> {
  const store = getStore({ name: betaalwijze === 'eigen' ? 'vakantieplanner-verbruik-eigen' : 'vakantieplanner-verbruik', consistency: 'strong' });
  const vandaag = new Date().toISOString().slice(0, 10);
  // Elke beurt van de maand staat onder zijn eigen dag.
  const { blobs } = await store.list({ prefix: vandaag.slice(0, 8) });
  if (blobs.length >= MAX_PER_MAAND) return 'maand';
  for (let beurt = 1; beurt <= MAX_PER_DAG; beurt++) {
    const { modified } = await store.setJSON(`${vandaag}/${beurt}`, true, { onlyIfNew: true });
    if (modified) return null;
  }
  return 'dag';
}
