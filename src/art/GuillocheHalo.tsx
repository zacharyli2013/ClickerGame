export function GuillocheHalo() {
  const petals = Array.from({ length: 18 }, (_, index) => index * 10);
  const fineAngles = Array.from({ length: 36 }, (_, index) => index * 5);
  return (
    <svg className="guilloche-halo" viewBox="0 0 800 800" fill="none" aria-hidden="true" focusable="false">
      <g transform="translate(400 400)">
        <circle r="384" stroke="currentColor" strokeWidth="1" opacity=".32" />
        <circle r="352" stroke="currentColor" strokeWidth=".7" opacity=".45" />
        <circle r="278" stroke="currentColor" strokeWidth=".8" opacity=".4" />
        <circle r="236" stroke="currentColor" strokeWidth=".55" opacity=".5" strokeDasharray="2 7" />
        {petals.map((angle) => (
          <ellipse key={angle} rx="382" ry="132" transform={`rotate(${angle})`} stroke="currentColor" strokeWidth=".7" />
        ))}
        {fineAngles.map((angle) => (
          <ellipse key={`fine-${angle}`} rx="344" ry="86" transform={`rotate(${angle})`} stroke="currentColor" strokeWidth=".42" opacity=".65" />
        ))}
        {Array.from({ length: 24 }, (_, index) => {
          const angle = (index / 24) * Math.PI * 2;
          return (
            <circle
              key={`bead-${index}`}
              cx={Math.cos(angle) * 302}
              cy={Math.sin(angle) * 302}
              r="3.2"
              fill="currentColor"
              opacity=".55"
            />
          );
        })}
      </g>
    </svg>
  );
}
