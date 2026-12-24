import { getStore, type Store } from '@netlify/blobs';
import type { Context } from '@netlify/functions';

/** Productie en previews krijgen elk een eigen store, zodat testen geen echte keuzes raakt. */
export function opslag(context: Context): Store {
  const omgeving = context.deploy?.context ?? 'dev';
  const name = omgeving === 'production' ? 'vakantieplanner' : `vakantieplanner-${omgeving.replace(/[^\w-]/g, '-')}`.slice(0, 64);
  return getStore({ name, consistency: 'strong' });
}

/** Zoveel plaatsen mag het gezin per dag laten uitzoeken. Elke keer kost Netlify-tegoed. */
const MAX_PER_DAG = 10;

/**
 * Reserveert een van de beurten van vandaag; onwaar als ze op zijn. De teller geldt
 * voor alle omgevingen samen, want ze delen hetzelfde tegoed.
 */
export async function neemBeurt(): Promise<boolean> {
  const store = getStore({ name: 'vakantieplanner-verbruik', consistency: 'strong' });
  const vandaag = new Date().toISOString().slice(0, 10);
  for (let beurt = 1; beurt <= MAX_PER_DAG; beurt++) {
    const { modified } = await store.setJSON(`${vandaag}/${beurt}`, true, { onlyIfNew: true });
    if (modified) return true;
  }
  return false;
}
