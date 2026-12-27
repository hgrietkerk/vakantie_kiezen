import { leesCode } from './gezinnen';

const CODE_SLEUTEL = 'vakantiekiezer-code';
/** Voor browsers zonder opslag: dan geldt de code tot het herladen. */
let geheugen: string | null = null;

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

/** Komt langs als de server de gezinscode niet (meer) accepteert. */
export const CODE_NODIG = 'gezinscode-nodig';

/** Een verzoek namens het gezin van dit apparaat; met `inhoud` is het een wijziging. */
export async function api(pad: string, { inhoud, lid }: { inhoud?: unknown; lid?: string | null } = {}): Promise<Response> {
  const code = bewaardeCode();
  const antwoord = await fetch(pad, {
    method: inhoud === undefined ? 'GET' : 'POST',
    headers: {
      ...(code && { 'x-gezinscode': code }),
      ...(lid && { 'x-lid': lid }),
      ...(inhoud !== undefined && { 'content-type': 'application/json' }),
    },
    body: inhoud === undefined ? undefined : JSON.stringify(inhoud),
  });
  // Is de code intussen op dit apparaat vernieuwd, dan zegt dit antwoord niets.
  if (antwoord.status === 401 && code === bewaardeCode()) window.dispatchEvent(new Event(CODE_NODIG));
  return antwoord;
}
