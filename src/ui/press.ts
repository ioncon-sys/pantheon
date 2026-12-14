import '../styles/press.css';

const TARGET = 'button, a[href], summary';
/** A quick tap still shows its press for this long. */
const HOLD_MS = 130;
/** How long the released state lasts: the press fades in 320ms; the plaque's band of light (styles/plaque.css) needs the rest. */
const FADE_MS = 560;
/** On touch, wait this long before showing a press, so starting a scroll on a button doesn't flash it. */
const SCROLL_GUARD_MS = 60;

const timers = new WeakMap<Element, ReturnType<typeof setTimeout>>();
const later = (el: Element, ms: number, fn: () => void) => {
  clearTimeout(timers.get(el));
  timers.set(el, setTimeout(fn, ms));
};
const down = (el: Element) => el.setAttribute('data-press', 'down');
const clear = (el: Element) => {
  clearTimeout(timers.get(el));
  el.removeAttribute('data-press');
};
const release = (el: Element, heldMs: number) =>
  later(el, Math.max(0, HOLD_MS - heldMs), () => {
    el.setAttribute('data-press', 'up');
    later(el, FADE_MS, () => clear(el));
  });

/** Every button answers a tap: it presses in and glows, then fades back (styles/press.css). */
export function initPressFeedback(): void {
  let pressed: { el: Element; shownAt?: number } | undefined;
  const find = (t: EventTarget | null) => {
    const el = t instanceof Element ? t.closest(TARGET) : null;
    return el && !el.matches(':disabled, [aria-disabled="true"]') ? el : undefined;
  };
  document.addEventListener('pointerdown', (e) => {
    const el = e.button === 0 ? find(e.target) : undefined;
    if (!el) return;
    const p: { el: Element; shownAt?: number } = { el };
    pressed = p;
    const show = () => {
      p.shownAt = performance.now();
      down(el);
    };
    clear(el);
    if (e.pointerType === 'touch') later(el, SCROLL_GUARD_MS, show);
    else show();
  });
  document.addEventListener('pointerup', () => {
    if (!pressed) return;
    const { el, shownAt } = pressed;
    pressed = undefined;
    if (shownAt === undefined) down(el);
    release(el, shownAt === undefined ? 0 : performance.now() - shownAt);
  });
  // The touch became a scroll.
  document.addEventListener('pointercancel', () => {
    if (pressed) clear(pressed.el);
    pressed = undefined;
  });
  // Keyboard and assistive-tech clicks arrive without a pointer.
  document.addEventListener('click', (e) => {
    const el = e.detail === 0 ? find(e.target) : undefined;
    if (!el) return;
    down(el);
    release(el, 0);
  }, true);
}
