interface Props<T> {
  opties: { waarde: T; label: string }[];
  waarde: T;
  kies: (waarde: T) => void;
  variant?: 'sorteer' | 'filter' | 'locatie' | 'vullend' | 'mobiel';
}

/** Rij knoppen waarvan er één gekozen is. */
export function Keuze<T extends string | number>({ opties, waarde, kies, variant = 'filter' }: Props<T>) {
  return (
    <div className={`keuze keuze--${variant}`}>
      {opties.map((o) => (
        <button key={o.waarde} type="button" aria-pressed={o.waarde === waarde} onClick={() => kies(o.waarde)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
