import { REGION_NAME, muscleMap, sessionMap, type Region } from './regions';

/**
 * Front and back figures drawn as armour plates on a 120 x 240 grid. Each plate is the
 * figure's left half; the right half is the mirror image about x = 60.
 */
type Plate = readonly [Region | null, string];

const FRONT: readonly Plate[] = [
  [null, '54,31 59,31 59,39 52,39'],
  ['sideDelt', '36,41 29,46 27,56 30,63 35,56'],
  ['frontDelt', '38,40 49,39 45,46 38,55 36,55'],
  ['chest', '51,41 59,42 59,62 50,66 41,62 39,57 46,47'],
  ['biceps', '30,65 36,59 38,64 37,81 33,89 28,85 27,73'],
  ['forearms', '27,89 33,93 31,110 27,126 22,126 22,110'],
  [null, '21,128 27,128 27,138 21,138'],
  ['abs', '51,68 59,68 59,79 51,79'],
  ['abs', '51,81 59,81 59,92 51,92'],
  ['abs', '51,94 59,94 59,106 52,108'],
  ['obliques', '42,65 49,68 49,100 45,106 41,96 40,80'],
  [null, '45,108 59,110 59,118 47,118'],
  ['quads', '41,119 51,122 53,150 52,172 45,178 39,170 37,146 38,128'],
  ['adductors', '53,120 59,120 59,128 55,152 53,146'],
  [null, '42,179 52,177 52,184 43,186'],
  ['calves', '41,188 50,188 50,204 48,224 44,226 40,210'],
  [null, '41,229 50,229 50,235 37,235'],
];

const BACK: readonly Plate[] = [
  [null, '54,31 59,31 59,39 52,39'],
  ['upperBack', '52,33 59,31 59,63 53,59 41,45 47,39'],
  ['rearDelt', '37,41 29,46 27,56 30,63 39,51'],
  ['triceps', '30,65 37,60 38,65 37,81 33,89 28,85 27,73'],
  ['forearms', '27,89 33,93 31,110 27,126 22,126 22,110'],
  [null, '21,128 27,128 27,138 21,138'],
  ['lats', '41,48 52,61 59,66 59,76 52,90 45,96 41,82 38,62'],
  ['lowerBack', '53,93 59,79 59,108 52,108 49,100'],
  ['glutes', '43,109 59,111 59,133 48,135 40,127'],
  ['hamstrings', '40,136 51,137 53,160 51,176 45,178 40,170 38,150'],
  ['adductors', '53,137 59,137 58,154 54,158'],
  [null, '42,179 52,177 52,184 43,186'],
  ['calves', '40,187 51,187 52,201 49,222 44,224 40,206'],
  [null, '41,229 50,229 50,235 37,235'],
];

type Paint = (region: Region) => { lit?: string; step?: number; title?: string };

function Figure({ plates, paint, x }: { plates: readonly Plate[]; paint: Paint; x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path className="body-head" d="M60 5 l8 3.5 3.5 8 -3.5 8 -8 3.5 -8 -3.5 -3.5 -8 3.5 -8z" />
      {plates.map(([region, points], i) => {
        const p = region ? paint(region) : {};
        return (
          <g key={i} className="body-plate" data-region={region ?? undefined} data-lit={p.lit} data-step={p.step}>
            {p.title && <title>{p.title}</title>}
            <polygon points={points} />
            <polygon points={points} transform="matrix(-1 0 0 1 120 0)" />
          </g>
        );
      })}
    </g>
  );
}

/** Both figures side by side, optionally labelled Front and Back. */
export function Figures({ paint, labels, className, label }: { paint: Paint; labels?: boolean; className?: string; label: string }) {
  return (
    <svg className={className} viewBox={`0 0 250 ${labels ? 256 : 240}`} role="img" aria-label={label}>
      <Figure plates={FRONT} paint={paint} x={0} />
      <Figure plates={BACK} paint={paint} x={130} />
      {labels && (
        <>
          <text className="body-side" x="60" y="254" textAnchor="middle">Front</text>
          <text className="body-side" x="190" y="254" textAnchor="middle">Back</text>
        </>
      )}
    </svg>
  );
}

interface Props {
  muscles: readonly string[];
  /** Hide the caption under the figures (the caller shows the muscle names itself). */
  bare?: boolean;
}

/** A small front-and-back thumbnail of everything a session trains. */
export function SessionBody({ lists }: { lists: readonly (readonly string[])[] }) {
  const lit = sessionMap(lists);
  if (lit.size === 0) return null;
  const main = [...lit].filter(([, s]) => s === 'main').map(([r]) => REGION_NAME[r]);
  return (
    <Figures className="session-body" paint={(r) => ({ lit: lit.get(r) })} label={`Trains ${main.join(', ')}`} />
  );
}

/** Front and back figures with the muscles an exercise works lit up: main in gold, others in a softer gold. */
export function BodyMap({ muscles, bare }: Props) {
  const lit = muscleMap(muscles);
  if (lit.size === 0) return null;
  const main = [...lit].filter(([, s]) => s === 'main').map(([r]) => REGION_NAME[r]);
  const also = [...lit].filter(([, s]) => s === 'also').map(([r]) => REGION_NAME[r]);
  const label = `Works ${main.join(', ')}${also.length ? `; also ${also.join(', ')}` : ''}`;
  return (
    <figure className="body-map" data-bare={bare || undefined}>
      <Figures paint={(r) => ({ lit: lit.get(r) })} labels label={label} />
      {!bare && (
        <figcaption>
          <span className="body-key" data-lit="main"><span className="body-key-h">Main</span>{main.join(', ')}</span>
          {also.length > 0 && <span className="body-key" data-lit="also"><span className="body-key-h">Also</span>{also.join(', ')}</span>}
        </figcaption>
      )}
    </figure>
  );
}
