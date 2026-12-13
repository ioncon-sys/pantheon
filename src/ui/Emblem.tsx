import type { GodId } from '../config/game';
import { GOD_IMAGE } from '../config/godImages';

interface Props {
  god: GodId;
  size?: number;
  title?: string;
}

/** A god's coin. Decorative unless it is given a title. */
export function Emblem({ god, size = 32, title }: Props) {
  return <img className="emb-coin" data-god={god} src={GOD_IMAGE[god]} width={size} height={size} alt={title ?? ''} aria-hidden={title ? undefined : true} draggable={false} decoding="async" />;
}
