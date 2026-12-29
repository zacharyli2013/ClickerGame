export function BackgroundPattern() {
  return (
    <svg className="bg-guilloche" aria-hidden="true" focusable="false" preserveAspectRatio="none">
      <defs>
        <pattern id="bgWavePattern" width="190" height="190" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">
          <g fill="none" stroke="#0F7A53" strokeWidth=".65">
            <ellipse cx="95" cy="95" rx="92" ry="34" />
            <ellipse cx="95" cy="95" rx="92" ry="34" transform="rotate(30 95 95)" />
            <ellipse cx="95" cy="95" rx="92" ry="34" transform="rotate(60 95 95)" />
            <ellipse cx="95" cy="95" rx="92" ry="34" transform="rotate(90 95 95)" />
            <ellipse cx="95" cy="95" rx="92" ry="34" transform="rotate(120 95 95)" />
            <ellipse cx="95" cy="95" rx="92" ry="34" transform="rotate(150 95 95)" />
            <circle cx="95" cy="95" r="22" />
          </g>
        </pattern>
        <pattern id="bgDots" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".65" fill="#D6A23C" opacity=".7" />
        </pattern>
        <radialGradient id="bgWarmth" cx="46%" cy="38%" r="68%">
          <stop offset="0" stopColor="#FFF8E5" stopOpacity=".95" />
          <stop offset=".6" stopColor="#F2EAD5" stopOpacity=".25" />
          <stop offset="1" stopColor="#D8C9A9" stopOpacity=".55" />
        </radialGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#bgWavePattern)" opacity=".105" />
      <rect width="100%" height="100%" fill="url(#bgDots)" opacity=".3" />
      <rect width="100%" height="100%" fill="url(#bgWarmth)" />
    </svg>
  );
}
