/** A faint sunflower seed head (golden-angle phyllotaxis), drawn for decoration. */
const GA = Math.PI * (3 - Math.sqrt(5));

export function SeedSpiral({ count = 377, className = "" }: { count?: number; className?: string }) {
  const dots = Array.from({ length: count }, (_, i) => {
    const t = Math.sqrt((i + 0.5) / count);
    const a = i * GA;
    return { x: +(100 + t * 96 * Math.cos(a)).toFixed(2), y: +(100 + t * 96 * Math.sin(a)).toFixed(2), r: +(0.5 + t * 1.25).toFixed(2), o: +(0.25 + t * 0.75).toFixed(2) };
  });
  return (
    <svg viewBox="0 0 200 200" aria-hidden focusable="false" className={className}>
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="currentColor" opacity={d.o} />
      ))}
    </svg>
  );
}
