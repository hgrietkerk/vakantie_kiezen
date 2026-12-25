// Vrije foto's van Wikipedia en Wikimedia Commons. De browser vraagt ze zelf op,
// want voor servers op een gedeeld adres is de dienst vaak dicht.

export interface Foto {
  adres: string;
  /** Wat erop staat: de titel van het Wikipedia-artikel. */
  onderwerp: string;
  maker: string;
  licentie: string;
  licentieAdres: string;
  /** Pagina op Commons met alle gegevens; die vermelding is verplicht. */
  pagina: string;
}

interface Artikelen {
  query?: {
    normalized?: { from: string; to: string }[];
    redirects?: { from: string; to: string }[];
    pages?: { title: string; pageimage?: string }[];
  };
}

interface Bestand {
  query?: {
    pages?: {
      imageinfo?: {
        thumburl?: string;
        descriptionurl: string;
        extmetadata?: Partial<Record<'Artist' | 'LicenseShortName' | 'LicenseUrl', { value: string }>>;
      }[];
    }[];
  };
}

/** De hoofdfoto's in de volgorde van de titels. Vlaggen en kaarten (svg, png) tellen niet mee. */
export function kiesBeelden(titels: string[], { query }: Artikelen) {
  const naar = (lijst: { from: string; to: string }[] | undefined, titel: string) =>
    lijst?.find((x) => x.from === titel)?.to ?? titel;
  return titels.flatMap((t) => {
    const titel = naar(query?.redirects, naar(query?.normalized, t));
    const beeld = query?.pages?.find((p) => p.title === titel)?.pageimage;
    return beeld && /\.jpe?g$/i.test(beeld) ? [{ onderwerp: titel, beeld }] : [];
  });
}

async function vraag<T>(site: string, velden: Record<string, string>): Promise<T> {
  const zoek = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', origin: '*', ...velden });
  const antwoord = await fetch(`https://${site}/w/api.php?${zoek}`);
  if (!antwoord.ok) throw new Error(`Foto opzoeken mislukt (${antwoord.status})`);
  return antwoord.json();
}

const zonderOpmaak = (html: string) =>
  new DOMParser().parseFromString(html, 'text/html').body.textContent.replace(/\s+/g, ' ').trim();

async function zoekIn(taal: 'en' | 'nl', titels: string[]): Promise<Foto | null> {
  if (!titels.length) return null;
  const artikelen = await vraag<Artikelen>(`${taal}.wikipedia.org`, {
    prop: 'pageimages', piprop: 'name', redirects: '1', titles: titels.join('|'),
  });
  for (const { onderwerp, beeld } of kiesBeelden(titels, artikelen)) {
    const bestand = await vraag<Bestand>('commons.wikimedia.org', {
      prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '1280',
      iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl', titles: `File:${beeld}`,
    });
    const info = bestand.query?.pages?.[0]?.imageinfo?.[0];
    if (!info?.thumburl) continue;
    const { Artist, LicenseShortName, LicenseUrl } = info.extmetadata ?? {};
    const licentieAdres = LicenseUrl?.value ?? '';
    return {
      adres: info.thumburl,
      onderwerp,
      maker: zonderOpmaak(Artist?.value ?? '') || 'onbekende maker',
      licentie: LicenseShortName?.value ?? '',
      licentieAdres: /^https?:\/\//.test(licentieAdres) ? licentieAdres : '',
      pagina: info.descriptionurl,
    };
  }
  return null;
}

const bewaard = new Map<string, Promise<Foto | null>>();

/** Een foto bij de onderwerpen die Claude koos, of anders van de plaats zelf. */
export function haalFoto(naam: string, onderwerpen: string[]) {
  const sleutel = [naam, ...onderwerpen].join('|');
  let foto = bewaard.get(sleutel);
  if (!foto) {
    foto = zoekIn('en', onderwerpen).then((f) => f ?? zoekIn('nl', [naam]));
    foto.catch(() => bewaard.delete(sleutel)); // volgende keer opnieuw proberen
    bewaard.set(sleutel, foto);
  }
  return foto;
}
