import type { MuscleSession } from './exercises';

interface Props {
  /** The muscle's name, as shown in the chart. */
  name: string;
  /** The muscle's sets for the week shown, in words. */
  total: string;
  sessions: readonly MuscleSession[];
  /** Sets logged in the week shown, by exercise id. */
  logged: ReadonlyMap<string, number>;
  onClose: () => void;
}

const setsLogged = (n: number) => `${n} ${n === 1 ? 'set' : 'sets'} logged`;

/** The exercises that train one muscle, grouped by session. Opens under the statues when a muscle is picked. */
export function MusclePanel({ name, total, sessions, logged, onClose }: Props) {
  return (
    <section className="muscle-panel" aria-label={`Exercises for ${name}`}>
      <header className="muscle-panel-head">
        <div>
          <h3 className="muscle-panel-h">{name}</h3>
          <p className="muscle-panel-total tnum">{total}</p>
        </div>
        <button type="button" className="icon-btn muscle-panel-close" aria-label={`Close ${name}`} onClick={onClose}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12 M18 6L6 18" /></svg>
        </button>
      </header>
      {sessions.length === 0 ? (
        <p className="muscle-panel-empty">No exercise in the program trains this muscle.</p>
      ) : (
        sessions.map((s) => (
          <div key={s.sessionId} className="muscle-session">
            <h4 className="muscle-session-h">{s.name}<span>{s.location === 'home' ? 'Home' : 'Office'}</span></h4>
            <ul className="muscle-ex-list">
              {s.exercises.map((x) => {
                const n = logged.get(x.itemId) ?? 0;
                return (
                  <li key={x.itemId} className="muscle-ex" data-kind={x.kind}>
                    <span className="muscle-ex-name">{x.exercise}</span>
                    <span className="muscle-ex-sub tnum">
                      <span>{x.kind === 'main' ? 'Main muscle' : 'Also worked'}{n > 0 && ` · ${setsLogged(n)}`}</span>
                      <span className="muscle-ex-rx">{x.rx ?? `From week ${x.fromWeek}`}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))
      )}
    </section>
  );
}
