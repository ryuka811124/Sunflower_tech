/** Sunflower_tech mark: a tiny phyllotaxis seed head (89 seeds at the golden angle). */
const GA = Math.PI * (3 - Math.sqrt(5));
const N = 89;
const dots = Array.from({ length: N }, (_, i) => {
  const r = Math.sqrt((i + 0.5) / N) * 10.4;
  const a = i * GA;
  return { x: 12 + r * Math.cos(a), y: 12 + r * Math.sin(a), s: 0.55 + 0.55 * (r / 10.4) };
});

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden focusable="false">
      {dots.map((d, i) => (
        <circle key={i} cx={d.x.toFixed(2)} cy={d.y.toFixed(2)} r={d.s.toFixed(2)} fill="currentColor" />
      ))}
    </svg>
  );
}
