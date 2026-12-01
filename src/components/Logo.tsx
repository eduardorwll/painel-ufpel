/** Isótipo original e simplificado da marca e-UFPEL (não é o brasão oficial). */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      role="img"
      aria-label="e-UFPEL"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="eufpel-grad" x1="0" y1="0" x2="32" y2="32">
          <stop stopColor="#0b5cab" />
          <stop offset="1" stopColor="#0ea5e9" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="29" height="29" rx="9" fill="url(#eufpel-grad)" />
      <path
        d="M21.5 12.2c-1-1.4-2.5-2.1-4.3-2.1-3.4 0-5.7 2.4-5.7 5.9s2.3 5.8 5.8 5.8c1.8 0 3.4-.8 4.4-2.2"
        stroke="#ffffff"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path d="M11.4 16.2h8.2" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
