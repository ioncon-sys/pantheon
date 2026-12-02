import { flushSync } from 'react-dom';

/**
 * Navigation animations through the View Transitions API (Safari 18+, Chrome).
 * drop: a page drops in from above (tabs). next / prev: the week slides sideways.
 * morph: elements sharing a view-transition-name morph between screens.
 * Without the API, or with reduced motion, the update simply happens.
 */
export type NavKind = 'drop' | 'next' | 'prev' | 'morph';

type ViewTransitionDoc = Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };

export function transition(kind: NavKind, update: () => void): Promise<void> {
  const doc = document as ViewTransitionDoc;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !doc.startViewTransition) {
    update();
    return Promise.resolve();
  }
  document.documentElement.dataset.nav = kind;
  const t = doc.startViewTransition(() => flushSync(update));
  return t.finished.catch(() => undefined).finally(() => {
    delete document.documentElement.dataset.nav;
  });
}
