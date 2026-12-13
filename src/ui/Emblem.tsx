import type { GodId } from '../config/game';
import { EMBLEM_PATHS as PATHS } from '../config/emblems';


interface Props {
  god: GodId;
  size?: number;
  title?: string;
}

export function Emblem({ god, size = 32, title }: Props) {
  return (
    <svg
      className="emb"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <path className="emb-body" d={PATHS[god]} fill="currentColor" fillOpacity={0.16} stroke="none" />
      <path d={PATHS[god]} />
    </svg>
  );
}
