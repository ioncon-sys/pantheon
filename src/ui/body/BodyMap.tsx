import { useId, type MouseEvent } from 'react';
import { BACK, FIGURE_H, FIGURE_W, FRONT } from './figure';
import { regionNear } from './hit';
import { REGION_NAME, muscleMap, sessionMap, type Region } from './regions';

type Art = typeof FRONT | typeof BACK;

type Paint = (region: Region) => { lit?: 'main' | 'also'; step?: number; title?: string };

/** An exercise's main muscle is drawn at the top heat step, its other muscles at the second. */
const LIT_STEP = { main: 4, also: 2 } as const;
const GAP = 20;
/** How far outside a muscle's outline a tap still counts, in screen pixels. */
const TAP_REACH_PX = 14;

/** One statue: the dark bronze figure, with a brighter copy of it showing through each worked muscle's outline. */
function Figure({ art, paint, x, id, picked }: { art: Art; paint: Paint; x: number; id: string; picked?: Region }) {
  const zones = art.outlines.map(([region, points]) => ({ region, points, ...paint(region) }));
  const stepOf = (z: (typeof zones)[number]) => (z.lit ? LIT_STEP[z.lit] : z.step ?? 0);
  return (
    <g transform={`translate(${x} 0)`}>
      <image href={art.cold} width={FIGURE_W} height={FIGURE_H} />
      {art.heat.map((href, i) => {
        const at = zones.filter((z) => stepOf(z) === i + 1);
        return at.length > 0 && (
          <g key={i}>
            <clipPath id={`${id}-${i}`}>{at.map((z, j) => <polygon key={j} points={z.points} />)}</clipPath>
            <image href={href} width={FIGURE_W} height={FIGURE_H} clipPath={`url(#${id}-${i})`} />
          </g>
        );
      })}
      {zones.some((z) => z.region === picked) && (
        <>
          <mask id={`${id}-m`} style={{ maskType: 'alpha' }}><image href={art.heat[3]} width={FIGURE_W} height={FIGURE_H} /></mask>
          <g className="body-picked" mask={`url(#${id}-m)`}>
            {zones.filter((z) => z.region === picked).map((z, i) => <polygon key={i} points={z.points} />)}
          </g>
        </>
      )}
      {zones.map((z, i) => (
        <polygon key={i} className="body-zone" data-region={z.region} data-lit={z.lit} data-step={z.step} points={z.points}>
          {z.title && <title>{z.title}</title>}
        </polygon>
      ))}
    </g>
  );
}

interface FiguresProps {
  paint: Paint;
  labels?: boolean;
  className?: string;
  label: string;
  /** The muscle to outline. */
  picked?: Region;
  /** Makes the statues tappable: called with the muscle under (or closest to) the tap. */
  onPick?: (region: Region) => void;
}

/** Both statues side by side, optionally labelled Front and Back. */
export function Figures({ paint, labels, className, label, picked, onPick }: FiguresProps) {
  const id = useId().replace(/:/g, '');
  const back = FIGURE_W + GAP;
  const pick = (e: MouseEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const scale = (FIGURE_W * 2 + GAP) / box.width;
    const x = (e.clientX - box.left) * scale;
    const y = (e.clientY - box.top) * scale;
    const reach = TAP_REACH_PX * scale;
    const hits = [regionNear(FRONT.outlines, x, y, reach), regionNear(BACK.outlines, x - back, y, reach)].filter((h) => h !== undefined);
    hits.sort((a, b) => a.distance - b.distance);
    if (hits[0]) onPick?.(hits[0].region);
  };
  return (
    <svg className={className} viewBox={`0 0 ${FIGURE_W * 2 + GAP} ${FIGURE_H + (labels ? 52 : 0)}`} role="img" aria-label={label} data-pick={onPick ? '' : undefined} onClick={onPick && pick}>
      <Figure art={FRONT} paint={paint} x={0} id={`${id}f`} picked={picked} />
      <Figure art={BACK} paint={paint} x={back} id={`${id}b`} picked={picked} />
      {labels && (
        <>
          <text className="body-side" x={FIGURE_W / 2} y={FIGURE_H + 42} textAnchor="middle">Front</text>
          <text className="body-side" x={FIGURE_W * 1.5 + GAP} y={FIGURE_H + 42} textAnchor="middle">Back</text>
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
