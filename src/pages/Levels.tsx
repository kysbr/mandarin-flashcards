import { Link } from "react-router-dom";
import { LEVELS } from "../data/words";
import { dayKey } from "../lib/dates";
import { levelStats, levelWords } from "../lib/srs";
import { useProgress } from "../lib/store";

const tones = ["tone-green", "tone-orange", "tone-cream"];

export default function Levels() {
  const { cards } = useProgress();
  const today = dayKey();

  return (
    <section className="view view-levels">
      <div className="section-head">
        <p className="eyebrow">Choose a level</p>
        <h2 className="section-title">What are you learning?</h2>
        <p className="lede">
          Based on the HSK (汉语水平考试) exam. Words you're about to forget come first, then new ones.
        </p>
      </div>
      <div className="level-grid">
        {LEVELS.map((lvl, i) => {
          const s = levelStats(levelWords(lvl), cards, today);
          const known = s.learned + s.mastered;
          const seen = s.total - s.fresh;
          const started = seen > 0;
          return (
            <Link key={lvl.id} to={`/study/${lvl.id}`} className={`level-card ${tones[i % 3]}`}>
              <span className="level-tag">{lvl.tag}</span>
              <span className="level-name">{lvl.name}</span>
              <p className="level-blurb">{lvl.blurb}</p>
              {started && (
                <div className="level-progress">
                  <div className="mini-track" aria-hidden="true">
                    <span className="seen" style={{ width: `${(seen / s.total) * 100}%` }} />
                    <span style={{ width: `${(known / s.total) * 100}%` }} />
                  </div>
                  <span>
                    {seen} / {s.total} started · {known} learned
                    {s.due > 0 && <> · <strong>{s.due} due</strong></>}
                  </span>
                </div>
              )}
              <span className="level-go">
                {s.due > 0 ? `Review ${s.due} due →` : started ? "Keep going →" : "Start →"}
              </span>
              <span className="level-numeral" aria-hidden="true">{lvl.numeral}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
