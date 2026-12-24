import { lazy, Suspense } from 'react';
import type { KaartProps } from './Wereldkaart';

// De kaartbibliotheek is groot en alleen hier nodig, dus die komt later binnen.
const Wereldkaart = lazy(() => import('./Wereldkaart'));

export const KaartVak = (props: KaartProps) => (
  <Suspense fallback={<p className="wereld__fout">Kaart laden…</p>}>
    <Wereldkaart {...props} />
  </Suspense>
);
