export function Hart({ vol, maat = 16 }: { vol: boolean; maat?: number }) {
  return (
    <svg aria-hidden="true" width={maat} height={maat} viewBox="0 0 16 16">
      <path
        d="M8 14S1.5 10 1.5 5.6A3.4 3.4 0 0 1 8 4a3.4 3.4 0 0 1 6.5 1.6C14.5 10 8 14 8 14z"
        fill={vol ? 'var(--accent)' : 'none'}
        stroke="var(--accent)"
        strokeWidth="1.5"
      />
    </svg>
  );
}
