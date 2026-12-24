import { lazy, Suspense } from 'react';
import type { KaartProps } from './Wereldkaart';

const Mislukt = () => (
  <div className="wereld__fout">
    <button type="button" className="knop" onClick={() => window.location.reload()}>Kaart opnieuw laden</button>
  </div>
);

// De kaartbibliotheek is groot en alleen hier nodig, dus die komt later binnen.
// Lukt dat niet, dan blijft de rest van de pagina werken.
const Wereldkaart = lazy(() =>
  import('./Wereldkaart').catch((e: unknown) => {
    console.error(e);
    return { default: Mislukt };
  }),
);

export const KaartVak = (props: KaartProps) => (
  <Suspense fallback={<p className="wereld__fout">Kaart laden…</p>}>
    <Wereldkaart {...props} />
  </Suspense>
);
