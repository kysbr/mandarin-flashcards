import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { DECK_SIZE, LEVELS } from "../data/words";
import { dayKey, relativeDay } from "../lib/dates";
import { buildDeck, levelWords, type Word } from "../lib/srs";
import { canSpeak, speak } from "../lib/speech";
import { getProgress, recordAnswer, setHidePinyin, useProgress } from "../lib/store";
import { currentStreak } from "../lib/streaks";
import { Flame } from "../components/TopBar";
import { useAuth } from "../lib/auth";
import { accountsEnabled } from "../lib/supabase";

type Answer = "known" | "learning";

/** A missed word comes back this many cards later in the same session… */
const REPEAT_GAP = 3;
/** …at most this many extra times. */
const MAX_REPEATS = 2;

interface Session {
  deck: Word[];
  queue: string[];
  pos: number;
  /** First answer per word: this is what updates the review schedule. */
  first: Record<string, Answer>;
  /** Most recent answer, shown as a tag on the card. */
  latest: Record<string, Answer>;
  repeats: Record<string, number>;
  /** Practice sessions (reviewing missed words again) don't change the schedule. */
  practice: boolean;
  done: boolean;
}

const newSession = (deck: Word[], practice = false): Session => ({
  deck,
  queue: deck.map((w) => w.id),
  pos: 0,
  first: {},
  latest: {},
  repeats: {},
  practice,
  done: false,
});

export default function Study() {
  const levelId = Number(useParams().level);
  const level = LEVELS.find((l) => l.id === levelId);

  const freshDeck = useCallback(
    () => (level ? buildDeck(levelWords(level), getProgress().cards, dayKey(), DECK_SIZE) : []),
    [level],
  );
  const [session, setSession] = useState<Session>(() => newSession(freshDeck()));
  const [flipped, setFlipped] = useState(false);
  const { hidePinyin } = useProgress();

  const byId = (id: string) => session.deck.find((w) => w.id === id)!;
  const word = session.done ? null : byId(session.queue[session.pos]);

  const goTo = (pos: number) => {
    if (pos < 0) return;
    setFlipped(false);
    setSession((s) => (pos >= s.queue.length ? { ...s, done: true } : { ...s, pos }));
  };

  const answer = (a: Answer) => {
    if (!word) return;
    const id = word.id;
    const isFirst = !(id in session.first);
    recordAnswer(id, a === "known", isFirst && !session.practice);

    setSession((s) => {
      const queue = s.queue.slice();
      const repeats = { ...s.repeats };
      if (a === "learning" && (repeats[id] ?? 0) < MAX_REPEATS) {
        repeats[id] = (repeats[id] ?? 0) + 1;
        queue.splice(Math.min(s.pos + 1 + REPEAT_GAP, queue.length), 0, id);
      }
      const pos = s.pos + 1;
      return {
        ...s,
        queue,
        repeats,
        pos: Math.min(pos, queue.length - 1),
        done: pos >= queue.length,
        first: isFirst ? { ...s.first, [id]: a } : s.first,
        latest: { ...s.latest, [id]: a },
      };
    });
    setFlipped(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (session.done || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      if (e.key === " ") {
        e.preventDefault(); // stop a focused button from also "clicking"
        (document.activeElement as HTMLElement | null)?.blur();
        setFlipped((f) => !f);
      } else if (e.key === "ArrowRight") goTo(session.pos + 1);
      else if (e.key === "ArrowLeft") goTo(session.pos - 1);
      else if (e.key === "1") answer("learning");
      else if (e.key === "2") answer("known");
      else if (e.key.toLowerCase() === "s" && word) speak(word.hanzi);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!level) return <Navigate to="/levels" replace />;
  if (session.deck.length === 0) return <Navigate to="/levels" replace />;

  if (session.done) {
    return (
      <Results
        session={session}
        levelName={level.name}
        onNext={() => setSession(newSession(freshDeck()))}
        onReviewMissed={(missed) => setSession(newSession(missed, true))}
      />
    );
  }

  const answered = Object.keys(session.first).length;
  const status = session.latest[word!.id];
  const isRepeat = session.queue.indexOf(word!.id) < session.pos;

  return (
    <section className="view view-study">
      <div className="study-head">
        <Link to="/levels" className="back-link">← Levels</Link>
        <h2 className="study-title">
          {level.name}
          {session.practice && <span className="practice-tag">Practice</span>}
        </h2>
        <button className="btn btn-ghost btn-small" onClick={() => setSession(newSession(freshDeck()))}>
          New set
        </button>
      </div>

      <div className="progress" aria-hidden="true">
        <div className="progress-bar" style={{ width: `${(answered / session.deck.length) * 100}%` }} />
      </div>
      <div className="study-meta">
        <span className="counter">
          {answered} / {session.deck.length} answered
          {isRepeat && <span className="repeat-tag">Again</span>}
        </span>
        <label className="toggle">
          <input type="checkbox" checked={hidePinyin} onChange={(e) => setHidePinyin(e.target.checked)} />
          <span>Hide pinyin</span>
        </label>
      </div>

      <div className="card-wrap">
        <div
          className={`card ${flipped ? "is-flipped" : ""} ${status ? `state-${status}` : ""}`}
          role="button"
          tabIndex={0}
          aria-label={flipped ? `Meaning: ${word!.english}. Press to flip back.` : `${word!.hanzi}. Press to reveal the meaning.`}
          onClick={() => setFlipped((f) => !f)}
          onKeyDown={(e) => e.key === "Enter" && setFlipped((f) => !f)}
        >
          <div className="card-inner" key={`${session.pos}-${word!.id}`}>
            <div className="card-face card-front">
              <span className="card-label">Character</span>
              <span className={`hanzi ${word!.hanzi.length >= 4 ? "long" : ""}`}>{word!.hanzi}</span>
              {hidePinyin ? (
                <span className="pinyin pinyin-hidden">Say it, then flip</span>
              ) : (
                <span className="pinyin">{word!.pinyin}</span>
              )}
              <span className="hint">Tap to flip</span>
            </div>
            <div className="card-face card-back">
              <span className="card-label">Meaning</span>
              <span className="english">{word!.english}</span>
              <span className="back-hanzi">
                {word!.hanzi} · <span className="py">{word!.pinyin}</span>
              </span>
            </div>
          </div>
          {canSpeak && (
            <button
              className="speak"
              aria-label={`Hear ${word!.hanzi} pronounced`}
              onClick={(e) => {
                e.stopPropagation();
                speak(word!.hanzi);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 9h4l5-4v14l-5-4H4z" />
                <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <div className="controls">
        <button className="btn btn-round" onClick={() => goTo(session.pos - 1)} aria-label="Previous card">←</button>
        <button className="btn btn-learning" onClick={() => answer("learning")}>Still learning</button>
        <button className="btn btn-known" onClick={() => answer("known")}>Got it</button>
        <button className="btn btn-round" onClick={() => goTo(session.pos + 1)} aria-label="Next card">→</button>
      </div>
      <p className="keys">
        Space to flip · ← → to move · 1 still learning · 2 got it{canSpeak && " · S to hear it"}
      </p>
    </section>
  );
}

function Results({
  session, levelName, onNext, onReviewMissed,
}: {
  session: Session;
  levelName: string;
  onNext: () => void;
  onReviewMissed: (missed: Word[]) => void;
}) {
  const { cards, activity } = useProgress();
  const { status } = useAuth();
  const today = dayKey();
  const streak = currentStreak(activity, today);
  const known = session.deck.filter((w) => session.first[w.id] === "known").length;
  const missed = session.deck.filter((w) => session.first[w.id] !== "known");
  const ratio = known / session.deck.length;

  return (
    <section className="view view-results">
      <div className="results-card">
        <p className="eyebrow">{levelName} · {session.practice ? "Practice complete" : "Session complete"}</p>
        <h2 className="section-title">{ratio === 1 ? "太棒了!" : ratio >= 0.5 ? "很好!" : "加油!"}</h2>
        <p className="results-score">
          <strong>{known}</strong> of {session.deck.length} known on the first try
        </p>
        <p className="results-streak">
          <Flame /> {streak} day streak
        </p>

        <div className="results-list">
          {session.deck.map((w) => {
            const a = session.first[w.id];
            const next = cards[w.id] && !session.practice ? `Next review ${relativeDay(today, cards[w.id].due)}` : null;
            return (
              <div key={w.id} className={`result-chip ${a ?? "skipped"}`}>
                <span className="zh">{w.hanzi}</span>
                <span className="en">{w.pinyin} — {w.english}</span>
                <span className="next">{a ? next : "Skipped"}</span>
              </div>
            );
          })}
        </div>

        <div className="results-actions">
          <button className="btn btn-primary" onClick={onNext}>Next set</button>
          {missed.length > 0 && (
            <button className="btn btn-ghost" onClick={() => onReviewMissed(missed)}>
              Practise {missed.length} missed
            </button>
          )}
          <Link to="/dashboard" className="btn btn-ghost">See progress</Link>
        </div>

        {accountsEnabled && status === "guest" && !session.practice && (
          <p className="results-guest">
            Saved on this device only. <Link to="/signup" state={{ from: "/dashboard" }}>Create a free account</Link> to keep
            your progress on any device.
          </p>
        )}
      </div>
    </section>
  );
}
