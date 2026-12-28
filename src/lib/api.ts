import { leesCode } from './gezinnen';

const CODE_SLEUTEL = 'vakantiekiezer-code';
/** Voor browsers zonder opslag: dan geldt de code tot het herladen. */
let geheugen: string | null = null;

/** De sleutel waarmee dit apparaat bij het gezin hoort. */
export function bewaardeCode(): string {
  if (geheugen !== null) return geheugen;
  try {
    return localStorage.getItem(CODE_SLEUTEL) ?? '';
  } catch {
    return '';
  }
}

export function bewaarCode(code: string) {
  geheugen = leesCode(code);
  try {
    localStorage.setItem(CODE_SLEUTEL, geheugen);
  } catch {
    // Blijft in het geheugen.
  }
}

const BEHEER_SLEUTEL = 'vakantiekiezer-beheer';
let beheer: string | null = null;

/** Het bewijs dat op dit tabblad de pincode van het beheer is ingevuld. */
const beheerbewijs = () => {
  if (beheer !== null) return beheer;
  try {
    return sessionStorage.getItem(BEHEER_SLEUTEL) ?? '';
  } catch {
    return '';
  }
};
export function bewaarBeheerbewijs(bewijs: string) {
  beheer = bewijs;
  try {
    sessionStorage.setItem(BEHEER_SLEUTEL, bewijs);
  } catch {
    // Blijft in het geheugen.
  }
}

/** Komt langs als de server de gezinscode niet (meer) accepteert. */
export const CODE_NODIG = 'gezinscode-nodig';

/** Meldt dit apparaat aan met de korte code van het gezin. */
export async function meldAanBijGezin(code: string): Promise<'gelukt' | 'fout' | 'dicht'> {
  const antwoord = await fetch('/api/aanmelden', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ code }),
  });
  if (antwoord.status === 429) return 'dicht';
  if (antwoord.status === 400 || antwoord.status === 422) return 'fout';
  if (!antwoord.ok) throw new Error(`Aanmelden mislukt (${antwoord.status})`);
  bewaarCode(((await antwoord.json()) as { sleutel: string }).sleutel);
  return 'gelukt';
}

/**
 * Een pagina van voor de korte codes bewaart de korte code in plaats van de sleutel, en wordt
 * daarna geweigerd. Wissel die alsnog in, zodat niemand opnieuw de code hoeft op te zoeken.
 */
export async function herstelSleutel() {
  const code = bewaardeCode();
  if (/^[A-Z]{3}[0-9]{2}$/.test(code) && (await meldAanBijGezin(code)) === 'fout') bewaarCode('');
}

/** Een verzoek namens het gezin van dit apparaat; met `inhoud` is het een wijziging. */
export async function api(pad: string, { inhoud, lid }: { inhoud?: unknown; lid?: string | null } = {}): Promise<Response> {
  const code = bewaardeCode();
  const antwoord = await fetch(pad, {
    method: inhoud === undefined ? 'GET' : 'POST',
    headers: {
      ...(code && { 'x-gezinscode': code }),
      ...(lid && { 'x-lid': lid }),
      ...(beheerbewijs() && { 'x-beheer': beheerbewijs() }),
      ...(inhoud !== undefined && { 'content-type': 'application/json' }),
    },
    body: inhoud === undefined ? undefined : JSON.stringify(inhoud),
  });
  // Is de code intussen op dit apparaat vernieuwd, dan zegt dit antwoord niets.
  if (antwoord.status === 401 && code === bewaardeCode()) window.dispatchEvent(new Event(CODE_NODIG));
  return antwoord;
}
