import type { Vervoermiddel } from '../data/types';

export const VERVOERNAAM: Record<Vervoermiddel, string> = {
  auto: 'Auto', trein: 'Trein', bus: 'Bus', boot: 'Boot', vliegtuig: 'Vliegtuig',
};

const TEKENING: Record<Vervoermiddel, string> = {
  auto: 'M3 13V9.5l1.8-4.6A1.5 1.5 0 0 1 6.2 4h5.6a1.5 1.5 0 0 1 1.4.9L15 9.5V13h-1.5v1.5h-2V13h-5v1.5h-2V13zm2.2-4h7.6l-1.3-3.4H6.5z',
  trein: 'M5.5 2h7A1.5 1.5 0 0 1 14 3.5V11a2 2 0 0 1-2 2l1.8 2.5h-1.9L10.8 14H7.2l-1.1 1.5H4.2L6 13a2 2 0 0 1-2-2V3.500A1.500 1.500 0 0 1 5.500 2zM5.600 4v3.500h6.800V4zm1.100 5.200v1.600h1.600V9.200zm3 0v1.600h1.600V9.200z',
  bus: 'M2 4.500A1.500 1.500 0 0 1 3.500 3h11A1.500 1.500 0 0 1 16 4.500V13h-1.500a1.700 1.700 0 0 1-3.400 0H6.900a1.700 1.700 0 0 1-3.400 0H2zM3.600 5v3.200h3V5zm4 0v3.200h3V5zm4 0v3.200h2.800V5z',
  boot: 'M8 2h2v2h3v4l2.800 1-1.600 4.500H3.800L2.200 9 5 8V4h3zM6.500 5.500v2L9 6.600l2.500.9v-2z',
  vliegtuig: 'M9 1.500c.8 0 1.200.9 1.200 2v3.300L16 10.200v1.600l-5.800-1.600v3.300l1.700 1.300v1.200L9 15.200 6.100 16v-1.200l1.700-1.300v-3.300L2 11.800v-1.600l5.800-3.400V3.500c0-1.100.4-2 1.200-2z',
};

export function VervoerIcoon({ vervoer }: { vervoer: Vervoermiddel }) {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18">
      <path d={TEKENING[vervoer]} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}
