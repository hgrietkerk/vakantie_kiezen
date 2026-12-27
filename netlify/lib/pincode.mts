import type { Store } from '@netlify/blobs';

// De pincode voor het beheer van de app, in de store met gezinnen onder `appbeheer`.
// Kwijt? Verwijder die sleutel in Netlify Blobs; daarna kan er een nieuwe worden gekozen.

interface Slot {
  /** De vaste gebruikersnaam; verandert niet als iemand de namen van het gezin aanpast. */
  naam: string;
  zout: string;
  hash: string;
  /** Ondertekent aanmeldingen. Een nieuwe pincode maakt de oude aanmeldingen ongeldig. */
  geheim: string;
  fouten: number;
  /** Tot wanneer er niet geprobeerd kan worden, in ms. */
  dichtTot?: number;
}

const SLEUTEL = 'appbeheer';
const MAX_FOUTEN = 5;
const DICHT_MS = 15 * 60_000;
const AANGEMELD_MS = 8 * 3600_000;

const tekst = (t: string) => new TextEncoder().encode(t);
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const willekeurig = (bytes: number) => hex(crypto.getRandomValues(new Uint8Array(bytes)));
/** Vergelijkt zonder dat de duur verraadt waar het verschil zit. */
const gelijk = (a: string, b: string) => {
  let verschil = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) verschil |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return verschil === 0;
};

async function hashVan(pin: string, zout: string) {
  const sleutel = await crypto.subtle.importKey('raw', tekst(pin), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: tekst(zout), iterations: 210_000 }, sleutel, 256));
}
async function maakSlot(naam: string, pin: string): Promise<Slot> {
  const zout = willekeurig(16);
  return { naam, zout, hash: await hashVan(pin, zout), geheim: willekeurig(32), fouten: 0 };
}
async function teken(slot: Slot, tot: string) {
  const sleutel = await crypto.subtle.importKey('raw', tekst(slot.geheim), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', sleutel, tekst(tot)));
}
async function maakBewijs(slot: Slot) {
  const tot = String(Date.now() + AANGEMELD_MS);
  return `${tot}.${await teken(slot, tot)}`;
}

const leesSlot = (store: Store) => store.get(SLEUTEL, { type: 'json' }) as Promise<Slot | null>;

/** De naam van de beheerder, of null zolang er geen pincode is. */
export const beheerdernaam = async (store: Store) => (await leesSlot(store))?.naam ?? null;

/** Of het verzoek van iemand komt die met de pincode is aangemeld. */
export async function isAangemeld(req: Request, store: Store): Promise<boolean> {
  const [tot, handtekening] = (req.headers.get('x-beheer') ?? '').split('.');
  if (!handtekening || !(Number(tot) > Date.now())) return false;
  const slot = await leesSlot(store);
  return !!slot && gelijk(handtekening, await teken(slot, tot));
}

/** Legt de eerste pincode vast; geeft het bewijs van aanmelden, of null als er al een is. */
export async function maakPin(store: Store, naam: string, pin: string): Promise<string | null> {
  const slot = await maakSlot(naam, pin);
  const { modified } = await store.setJSON(SLEUTEL, slot, { onlyIfNew: true });
  return modified ? maakBewijs(slot) : null;
}

/** Controleert de pincode en vervangt die eventueel. Na te veel fouten gaat het een kwartier dicht. */
export async function meldAan(store: Store, pin: string, nieuw?: string): Promise<{ bewijs: string } | 'fout' | 'dicht'> {
  for (let poging = 0; poging < 5; poging++) {
    const nu = await store.getWithMetadata(SLEUTEL, { type: 'json' });
    if (!nu?.etag) return 'fout';
    const slot = nu.data as Slot;
    if (slot.dichtTot && slot.dichtTot > Date.now()) return 'dicht';
    const goed = gelijk(await hashVan(pin, slot.zout), slot.hash);
    const fouten = (slot.dichtTot ? 0 : slot.fouten) + 1;
    const na: Slot = goed
      ? { ...(nieuw ? await maakSlot(slot.naam, nieuw) : slot), fouten: 0, dichtTot: undefined }
      : { ...slot, fouten, dichtTot: fouten >= MAX_FOUTEN ? Date.now() + DICHT_MS : undefined };
    // Pas antwoorden als de poging is geteld, anders kan iemand er veel tegelijk doen.
    const { modified } = await store.setJSON(SLEUTEL, na, { onlyIfMatch: nu.etag });
    if (!modified) continue;
    if (goed) return { bewijs: await maakBewijs(na) };
    return na.dichtTot ? 'dicht' : 'fout';
  }
  return 'dicht';
}
