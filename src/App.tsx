import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { onthoudVakantie } from './lib/begin';
import { useGezin } from './lib/gezin';
import { Navigate as NavigateBinnen } from './lib/nav';
import { PlannerProvider } from './lib/planner';
import { useMobiel } from './lib/useMobiel';
import { Beheer } from './screens/Beheer';
import { Gezin } from './screens/Gezin';
import { Gezinnen } from './screens/Gezinnen';
import { Instellingen } from './screens/Instellingen';
import { Kaart } from './screens/Kaart';
import { Locatie } from './screens/Locatie';
import { MobielKaart } from './screens/MobielKaart';
import { MobielLocatie } from './screens/MobielLocatie';
import { MobielReisroute } from './screens/MobielReisroute';
import { NieuweVakantie } from './screens/NieuweVakantie';
import { Overzicht } from './screens/Overzicht';
import { Reisroute } from './screens/Reisroute';
import { Reisroutes } from './screens/Reisroutes';

/** De schermen van één vakantie. */
function VakantieSchermen() {
  const mobiel = useMobiel();
  const { vakantie: id } = useParams();
  const vakantie = useGezin().vakanties.find((v) => v.id === id);
  const bekend = vakantie?.id;
  useEffect(() => {
    if (bekend) onthoudVakantie(bekend);
  }, [bekend]);
  if (!vakantie) return <Navigate to="/" replace />;
  return (
    <PlannerProvider key={vakantie.id} vakantie={vakantie}>
      <Routes>
        <Route path="/" element={mobiel ? <MobielKaart /> : <Kaart />} />
        <Route path="/instellingen" element={<Instellingen />} />
        <Route path="/locatie/:id" element={mobiel ? <MobielLocatie /> : <Locatie />} />
        <Route path="/beheer" element={<Beheer />} />
        <Route path="/routes" element={<Reisroutes />} />
        <Route path="/routes/:id" element={mobiel ? <MobielReisroute /> : <Reisroute />} />
        <Route path="*" element={<NavigateBinnen to="/" replace />} />
      </Routes>
    </PlannerProvider>
  );
}

export function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const { ik, hoofdbeheerder } = useGezin();
  if (!ik) return <Gezin poort />;
  return (
    <Routes>
      <Route path="/" element={<Overzicht />} />
      <Route path="/nieuw" element={<NieuweVakantie />} />
      <Route path="/gezin" element={<Gezin />} />
      {hoofdbeheerder && <Route path="/gezinnen" element={<Gezinnen />} />}
      <Route path="/v/:vakantie/*" element={<VakantieSchermen />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
