const SLEUTEL = 'waarheen-binnen';
const LAATSTE = 'vakantiekiezer-laatste';

export const onthoudVakantie = (id: string) => {
  try {
    localStorage.setItem(LAATSTE, id);
  } catch {
    // Dan begint het volgende bezoek op het overzicht.
  }
};

export const laatsteVakantie = () => {
  try {
    return localStorage.getItem(LAATSTE);
  } catch {
    return null;
  }
};

/**
 * Wie de app binnenkomt, begint op de kaart: van de vakantie in het adres, of anders van de laatste
 * (zie het overzicht). Herladen blijft op dezelfde pagina, net als een pagina die vanuit de app in een
 * nieuw tabblad wordt geopend.
 */
export function beginOpKaart() {
  try {
    if (sessionStorage.getItem(SLEUTEL)) return;
    sessionStorage.setItem(SLEUTEL, '1');
  } catch {
    // Zonder opslag is herladen niet te herkennen; blijf dan op de gevraagde pagina.
    return;
  }
  // Na het wachtwoordscherm verwijst de pagina naar zichzelf; dat telt als binnenkomen.
  const vanuitApp = document.referrer.startsWith(location.origin + '/') && document.referrer !== location.href;
  if (vanuitApp) return;
  const vakantie = location.pathname.match(/^\/v\/[^/]+/)?.[0];
  // React Router leest de staat uit `usr`.
  if (vakantie) history.replaceState(null, '', vakantie);
  else history.replaceState({ usr: { begin: true } }, '', '/');
}
