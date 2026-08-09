export default function StatRing({ done, total }) {
  const pct = total > 0 ? done / total : 0;
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - pct);

  return (
    <div className="stat-ring-wrap">
      <div className="stat-ring-label">
        <div className="stat-ring-value">{done}/{total}</div>
        <div className="stat-ring-caption">today done</div>
      </div>
      <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="22" cy="22" r={radius} fill="none" stroke="var(--line)" strokeWidth="4" />
        <circle
          cx="22" cy="22" r={radius} fill="none"
          stroke="var(--accent-2)" strokeWidth="4" strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 22 22)"
          style={{ transition: 'stroke-dashoffset 0.3s ease' }}
        />
      </svg>
    </div>
  );
}
