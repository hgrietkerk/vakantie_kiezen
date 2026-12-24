interface Props {
  waarde: number;
  min: number;
  max: number;
  tekst: string;
  minderLabel: string;
  meerLabel: string;
  zet: (waarde: number) => void;
}

export function Teller({ waarde, min, max, tekst, minderLabel, meerLabel, zet }: Props) {
  return (
    <div className="teller">
      <button type="button" className="vierkant" aria-label={minderLabel} onClick={() => zet(Math.max(min, waarde - 1))}>
        −
      </button>
      <strong>{tekst}</strong>
      <button type="button" className="vierkant" aria-label={meerLabel} onClick={() => zet(Math.min(max, waarde + 1))}>
        +
      </button>
    </div>
  );
}
