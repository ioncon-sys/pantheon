import { Emblem } from './Emblem';
import { Calendar, Summit, Tick } from './Icons';

/** First-week orientation: how the checklist, the week and the climb work. Dismissed once read. */
export function Welcome({ onDismiss }: { onDismiss: () => void }) {
  return (
    <section className="welcome" aria-labelledby="welcome-h">
      <div className="welcome-top">
        <span className="welcome-seal" aria-hidden><Emblem god="hermes" size={48} /></span>
        <div>
          <p className="welcome-eyebrow">Week 1</p>
          <h2 id="welcome-h" className="welcome-title">How Pantheon works</h2>
        </div>
      </div>
      <ol className="welcome-steps">
        <li>
          <span className="welcome-icon" aria-hidden><Tick /></span>
          <p><strong>Every exercise is a checkbox.</strong> Tap the box when it's done, or open it to log your sets. The first time through, pick a weight you can lift for the reps shown; that session becomes your baseline.</p>
        </li>
        <li>
          <span className="welcome-icon" aria-hidden><Calendar /></span>
          <p><strong>The week is what counts.</strong> Each session has a suggested day, but any day from Monday to Sunday is fine. Overdue only means past its day, not failed.</p>
        </li>
        <li>
          <span className="welcome-icon" aria-hidden><Summit /></span>
          <p><strong>Climb from Hermes to Zeus.</strong> Sets, full weeks and personal records earn XP. Missed work counts as lost gains and costs XP. Zeus waits at level 35.</p>
        </li>
      </ol>
      <button type="button" className="btn" onClick={onDismiss}>Got it</button>
    </section>
  );
}
