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
 * Wie de app binnenkomt, begint op de kaart van de laatste vakantie, ook via een bewaard adres; zie
 * het overzicht. Herladen blijft op dezelfde pagina, net als een pagina die vanuit de app in een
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
  // React Router leest de staat uit `usr`.
  if (!vanuitApp) history.replaceState({ usr: { begin: true } }, '', '/');
}
