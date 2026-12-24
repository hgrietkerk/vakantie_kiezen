import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useMobiel } from './lib/useMobiel';
import { usePlanner } from './lib/planner';
import { Gezin } from './screens/Gezin';
import { Instellingen } from './screens/Instellingen';
import { Kaart } from './screens/Kaart';
import { Locatie } from './screens/Locatie';
import { MobielKaart } from './screens/MobielKaart';
import { MobielLocatie } from './screens/MobielLocatie';
import { MobielReisroute } from './screens/MobielReisroute';
import { Reisroute } from './screens/Reisroute';
import { Reisroutes } from './screens/Reisroutes';
import { Vluchten } from './screens/Vluchten';

export function App() {
  const mobiel = useMobiel();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const { ik } = usePlanner();
  if (!ik) return <Gezin />;

  const KaartScherm = mobiel ? MobielKaart : Kaart;
  return (
    <Routes>
      <Route path="/" element={<KaartScherm />} />
      <Route path="/bevestigen" element={<KaartScherm paneel="bevestigen" />} />
      <Route path="/uitzoeken" element={<KaartScherm paneel="uitzoeken" />} />
      <Route path="/gezin" element={<Gezin terug="/" />} />
      <Route path="/instellingen" element={<Instellingen />} />
      <Route path="/locatie/:id" element={mobiel ? <MobielLocatie /> : <Locatie />} />
      <Route path="/locatie/:id/vluchten" element={<Vluchten />} />
      <Route path="/routes" element={<Reisroutes />} />
      <Route path="/routes/:id" element={mobiel ? <MobielReisroute /> : <Reisroute />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
