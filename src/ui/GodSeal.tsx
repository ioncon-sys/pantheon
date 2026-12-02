/** The seal behind each god's emblem: two octagonal rims and a ring of rays. */
export function GodSeal({ tone }: { tone: 'veiled' | 'gold' | 'summit' }) {
  const c = 84;
  const oct = (r: number) => Array.from({ length: 8 }, (_, k) => {
    const a = (Math.PI / 8) * (2 * k + 1);
    return `${(c + r * Math.cos(a)).toFixed(1)},${(c + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
  return (
    <svg className="god-seal" data-tone={tone} viewBox="0 0 168 168" aria-hidden>
      <polygon className="seal-rim" points={oct(82)} />
      <polygon className="seal-rim2" points={oct(74)} />
      {Array.from({ length: 32 }, (_, k) => {
        const a = (Math.PI * 2 * k) / 32;
        const r1 = k % 4 === 0 ? 50 : 54;
        return <line key={k} className="seal-ray" x1={c + r1 * Math.cos(a)} y1={c + r1 * Math.sin(a)} x2={c + 64 * Math.cos(a)} y2={c + 64 * Math.sin(a)} />;
      })}
      <circle className="seal-field" cx={c} cy={c} r="46" />
    </svg>
  );
}

