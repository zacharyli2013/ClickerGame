export function GoldenBillArt({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 128 72"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="goldenBillPaper" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFF0A7" />
          <stop offset="0.46" stopColor="#F4CC6A" />
          <stop offset="1" stopColor="#D49A2B" />
        </linearGradient>
        <linearGradient id="goldenBillFoam" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity=".8" />
          <stop offset=".35" stopColor="#FFE58D" stopOpacity=".3" />
          <stop offset=".6" stopColor="#FFFFFF" stopOpacity=".6" />
          <stop offset="1" stopColor="#B9F1D2" stopOpacity=".35" />
        </linearGradient>
        <pattern id="goldenBillDots" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(25)">
          <circle cx="2" cy="2" r=".7" fill="#8D5B10" opacity=".42" />
        </pattern>
      </defs>
      <rect x="2" y="2" width="124" height="68" rx="12" fill="url(#goldenBillPaper)" stroke="#7C5111" strokeWidth="2.8" />
      <rect x="7" y="7" width="114" height="58" rx="8" fill="none" stroke="#FFF2B2" strokeWidth="1.15" />
      <rect x="10" y="10" width="108" height="52" rx="6" fill="none" stroke="#8D5B10" strokeWidth="0.65" strokeDasharray="1.2 3.2" />
      <rect x="10" y="10" width="108" height="52" rx="6" fill="url(#goldenBillDots)" />
      <rect x="10" y="10" width="108" height="52" rx="6" fill="url(#goldenBillFoam)" opacity=".45" />
      <g fill="none" stroke="#8D5B10" strokeWidth=".55" opacity=".45">
        <ellipse cx="26" cy="36" rx="12" ry="20" />
        <ellipse cx="26" cy="36" rx="20" ry="11" transform="rotate(32 26 36)" />
        <ellipse cx="102" cy="36" rx="12" ry="20" />
        <ellipse cx="102" cy="36" rx="20" ry="11" transform="rotate(-32 102 36)" />
      </g>
      <text x="21" y="46" textAnchor="middle" fontFamily="'Fraunces Variable', Georgia, serif" fontSize="29" fontWeight="700" fill="#6B450E">
        1
      </text>
      <text x="107" y="46" textAnchor="middle" fontFamily="'Fraunces Variable', Georgia, serif" fontSize="29" fontWeight="700" fill="#6B450E">
        1
      </text>
      <text x="64" y="17.6" textAnchor="middle" fontFamily="'DM Sans Variable', sans-serif" fontSize="4.6" fontWeight="800" letterSpacing="1.3" fill="#6B450E">
        GOLDEN BILL
      </text>
      <circle cx="64" cy="37" r="19.5" fill="#FFF4BD" stroke="#7C5111" strokeWidth="1.7" />
      <circle cx="64" cy="37" r="16" fill="none" stroke="#B47B1D" strokeWidth="0.8" strokeDasharray="1.2 2.8" />
      <g transform="translate(64 36)">
        <circle cx="-3" cy="-2" r="2.2" fill="#14261F" />
        <circle cx="5" cy="-2" r="2.2" fill="#14261F" />
        <circle cx="-2.2" cy="-2.8" r=".7" fill="#FFF9E9" />
        <circle cx="5.8" cy="-2.8" r=".7" fill="#FFF9E9" />
        <path d="M-7 4c2.4 3.6 5.4 5.1 8 5.1s5.6-1.5 8-5.1c0 5.3-3.2 8.4-8 8.4S-7 9.3-7 4Z" fill="#FFF9EC" stroke="#14261F" strokeWidth="1.4" />
        <path d="m-8 12.6 5-2.2 4 2.4 4-2.4 5 2.2-5 4.3-4-1.9-4 1.9Z" fill="#DE5D3F" stroke="#7C2A17" strokeWidth="1" />
      </g>
      <text x="64" y="65.5" textAnchor="middle" fontFamily="'DM Sans Variable', sans-serif" fontSize="4.4" fontWeight="800" letterSpacing="1.5" fill="#6B450E">
        CATCH ME · IN CLICKS WE TRUST
      </text>
      <g fill="#FFFDF0">
        <path d="M34 17.5c.4 2.5 1.2 3.4 3.8 3.9-2.6.5-3.4 1.4-3.8 3.9-.4-2.5-1.2-3.4-3.8-3.9 2.6-.5 3.4-1.4 3.8-3.9Z" />
        <path d="M96 45.5c.3 1.9 1 2.7 2.9 3.1-1.9.4-2.6 1.1-2.9 3-.4-1.9-1-2.6-3-3 2-.4 2.6-1.2 3-3.1Z" />
      </g>
      <path d="M9 9h14" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity=".55" />
    </svg>
  );
}
