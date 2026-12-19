import { useLayoutEffect, useRef } from 'react';
import { PANTHEON } from '../config/game';
import type { Myth } from '../config/myths';

interface Props {
  myth: Myth | undefined;
  /** The level it was unlocked at, when that differs from the story's own (the Zeus stories come round again). */
  level?: number;
  onClose: () => void;
}

/** One myth, to read after a level-up or again from the god's page. */
export function StorySheet({ myth, level, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (myth && !d.open) {
      d.showModal();
      d.scrollTop = 0;
    }
    if (!myth && d.open) d.close();
  }, [myth]);

  if (!myth) return <dialog ref={ref} className="sheet story-sheet" />;
  const god = PANTHEON.find((g) => g.id === myth.god)!;
  return (
    <dialog ref={ref} className="sheet story-sheet" onClose={onClose} aria-labelledby="story-h" data-summit={myth.god === 'zeus' || undefined}>
      <article className="sheet-body story-body">
        <p className="story-eyebrow tnum">Level {level ?? myth.level} · {god.name}</p>
        <h2 id="story-h" className="god-name story-title">{myth.title}</h2>
        {myth.about && <p className="story-about">{myth.about}</p>}
        <div className="story-text">
          {myth.body.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        <footer className="story-sources">
          <p className="story-sources-h">Retold from</p>
          <ul>{myth.sources.map((s) => <li key={s}>{s}</li>)}</ul>
        </footer>
        <button type="button" className="sheet-close" onClick={onClose}>Close</button>
      </article>
    </dialog>
  );
}
