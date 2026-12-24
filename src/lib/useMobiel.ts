import { useSyncExternalStore } from 'react';

const media = window.matchMedia('(max-width: 767px)');

const abonneer = (bijWijziging: () => void) => {
  media.addEventListener('change', bijWijziging);
  return () => media.removeEventListener('change', bijWijziging);
};

/** Of het telefoonontwerp getoond moet worden. */
export const useMobiel = () => useSyncExternalStore(abonneer, () => media.matches);
