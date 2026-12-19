import { flushSync } from 'react-dom';

/**
 * Navigation animations through the View Transitions API (Safari 18+, Chrome).
 * drop: a page drops in from above (tabs). next / prev: the week slides sideways and locks into place.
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

/** The lock at the end of a week slide: the week title clicks into place like a detent. Off with reduced motion. */
export function lockIn(el: Element | null | undefined): void {
  if (!el?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  el.animate(
    [
      { transform: 'scale(1)' },
      { transform: 'scale(1.1)', offset: 0.35 },
      { transform: 'scale(0.97)', offset: 0.7 },
      { transform: 'scale(1)' },
    ],
    { duration: 280, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' },
  );
}
