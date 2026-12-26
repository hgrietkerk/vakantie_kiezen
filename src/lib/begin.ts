const SLEUTEL = 'waarheen-binnen';

/**
 * Wie de app binnenkomt, begint op de kaart, ook via een bewaard adres. Herladen blijft op dezelfde
 * pagina, net als een pagina die vanuit de app in een nieuw tabblad wordt geopend.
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
  if (!vanuitApp) history.replaceState(null, '', '/');
}
