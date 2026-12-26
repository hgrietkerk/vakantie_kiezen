import { getStore, type Store } from '@netlify/blobs';
import type { Context } from '@netlify/functions';

/** Productie en previews krijgen elk een eigen store, zodat testen geen echte keuzes raakt. */
export function opslag(context: Context): Store {
  const omgeving = context.deploy?.context ?? 'dev';
  const name = omgeving === 'production' ? 'vakantieplanner' : `vakantieplanner-${omgeving.replace(/[^\w-]/g, '-')}`.slice(0, 64);
  return getStore({ name, consistency: 'strong' });
}

/** Zoveel plaatsen mag het gezin laten uitzoeken. Elke keer kost Netlify-tegoed. */
const MAX_PER_DAG = 10;
const MAX_PER_MAAND = 25;

/**
 * Reserveert een beurt en geeft null, of zegt welk maximum is bereikt. De teller geldt
 * voor alle omgevingen samen, want ze delen hetzelfde tegoed.
 */
export async function neemBeurt(): Promise<'dag' | 'maand' | null> {
  const store = getStore({ name: 'vakantieplanner-verbruik', consistency: 'strong' });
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
