import type { CategoryId } from "@/content/site";

/**
 * A drawn cover for a work that has no image yet: gold line art on a deep
 * colour, one motif per category (browser windows, phones, a seed spiral,
 * a network of nodes), varied a little by the work's number.
 */
const BG: Record<CategoryId, [string, string]> = {
  web: ["#1d0f45", "#3a1670"],
  app: ["#2a0b3a", "#6b1450"],
  ai: ["#071a33", "#123f63"],
  system: ["#1f1008", "#5a2a0c"],
};
const GA = Math.PI * (3 - Math.sqrt(5));
const f = (v: number) => +v.toFixed(2);

function Motif({ category, n }: { category: CategoryId; n: number }) {
  const s = (n * 37) % 23;
  if (category === "web")
    return (
      <g fill="none" stroke="#ffd34d" strokeWidth="1">
        {[0, 1, 2].map((i) => {
          const x = 70 + i * 34 + s;
          const y = 40 + i * 22;
          return (
            <g key={i} opacity={0.4 + i * 0.25}>
              <rect x={x} y={y} width="150" height="96" rx="3" fill="#0b0720" fillOpacity="0.55" />
              <line x1={x} x2={x + 150} y1={y + 14} y2={y + 14} />
              {[0, 1, 2].map((d) => (
                <circle key={d} cx={x + 9 + d * 8} cy={y + 7} r="2" />
              ))}
              <line x1={x + 14} x2={x + 90} y1={y + 36} y2={y + 36} strokeWidth="3" strokeLinecap="round" />
              <line x1={x + 14} x2={x + 120} y1={y + 50} y2={y + 50} opacity="0.5" />
              <line x1={x + 14} x2={x + 104} y1={y + 60} y2={y + 60} opacity="0.5" />
            </g>
          );
        })}
      </g>
    );
  if (category === "app")
    return (
      <g fill="none" stroke="#ffd34d" strokeWidth="1">
        {[0, 1].map((i) => {
          const x = 108 + i * 64 + s * 0.6;
          const y = 30 + i * 18;
          return (
            <g key={i} opacity={0.55 + i * 0.4}>
              <rect x={x} y={y} width="66" height="134" rx="11" fill="#12061c" fillOpacity="0.6" />
              <line x1={x + 26} x2={x + 40} y1={y + 8} y2={y + 8} strokeLinecap="round" />
              {Array.from({ length: 9 }, (_, k) => (
                <rect key={k} x={x + 10 + (k % 3) * 17} y={y + 22 + Math.floor(k / 3) * 17} width="12" height="12" rx="3.5" opacity={(k + i + n) % 4 === 0 ? 1 : 0.45} fill={(k + i + n) % 4 === 0 ? "#ffd34d" : "none"} />
              ))}
              <rect x={x + 10} y={y + 80} width="46" height="34" rx="4" opacity="0.5" />
            </g>
          );
        })}
      </g>
    );
  if (category === "ai") {
    const N = 144;
    const cx = 160 + s;
    return (
      <g>
        {Array.from({ length: N }, (_, i) => {
          const r = Math.sqrt((i + 0.5) / N) * 78;
          const a = i * GA + n;
          const x = cx + r * Math.cos(a);
          const y = 100 + r * Math.sin(a);
          return <circle key={i} cx={f(x)} cy={f(y)} r={f(0.7 + (r / 78) * 1.6)} fill="#ffd34d" opacity={f(0.3 + (r / 78) * 0.7)} />;
        })}
        <circle cx={cx} cy="100" r="86" fill="none" stroke="#ffd34d" strokeOpacity="0.35" strokeDasharray="1 5" />
      </g>
    );
  }
  const nodes = Array.from({ length: 9 }, (_, i) => ({ x: 70 + (i % 3) * 90 + ((i * 7 + s) % 13), y: 42 + Math.floor(i / 3) * 58 }));
  const links = [
    [0, 1], [1, 2], [0, 3], [1, 4], [2, 5], [3, 4], [4, 5], [3, 6], [4, 7], [5, 8], [6, 7], [7, 8],
  ].filter((_, k) => (k + n) % 5 !== 0);
  return (
    <g stroke="#ffd34d" fill="none">
      {links.map(([a, b], k) => (
        <path key={k} d={`M${nodes[a].x} ${nodes[a].y} H${(nodes[a].x + nodes[b].x) / 2} V${nodes[b].y} H${nodes[b].x}`} strokeOpacity="0.45" />
      ))}
      {nodes.map((p, i) => (
        <rect key={i} x={p.x - 9} y={p.y - 9} width="18" height="18" rx="2" fill="#1a0c04" strokeOpacity={i === 4 ? 1 : 0.7} />
      ))}
      <rect x={nodes[4].x - 4} y={nodes[4].y - 4} width="8" height="8" fill="#ffd34d" stroke="none" />
    </g>
  );
}

export function WorkCover({ category, n }: { category: CategoryId; n: number }) {
  const [a, b] = BG[category];
  const id = `wc-${category}-${n}`;
  return (
    <svg viewBox="0 0 320 200" aria-hidden focusable="false" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`${id}-bg`} x1={n % 2} x2={1 - (n % 2)} y1="0" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx={0.15 + ((n * 0.37) % 0.75)} cy={n % 2 ? 0.05 : 0.95} r="0.75">
          <stop offset="0" stopColor="#ffb238" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ffb238" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="320" height="200" fill={`url(#${id}-bg)`} />
      <rect width="320" height="200" fill={`url(#${id}-glow)`} />
      <g transform={`translate(${f(((n * 29) % 50) - 25)} ${f(((n * 17) % 24) - 12)}) rotate(${f(((n * 23) % 11) - 5)} 160 100) translate(160 100) scale(${f(0.82 + ((n * 13) % 7) * 0.05)}) translate(-160 -100)`}>
        <Motif category={category} n={n} />
      </g>
      <text x="16" y="188" fontFamily="var(--font-geist-mono), monospace" fontSize="9" letterSpacing="2" fill="#ffd34d" fillOpacity="0.55">
        {String(n).padStart(2, "0")}
      </text>
    </svg>
  );
}
