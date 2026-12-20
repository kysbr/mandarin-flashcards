import { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { useProgress } from "../lib/store";

// Three.js is the heaviest dependency; load it separately so text and buttons appear first.
const Hero3D = lazy(() => import("../components/Hero3D"));

const FEATURES = [
  {
    zh: "记",
    title: "Spaced repetition",
    text: "Each word comes back right before you'd forget it, so fewer reviews make it stick.",
  },
  {
    zh: "听",
    title: "See it, say it, hear it",
    text: "Characters, pinyin and native pronunciation together, so you remember a word in more than one way.",
  },
  {
    zh: "天",
    title: "Daily streaks",
    text: "Short sessions every day beat long cramming. Your streak keeps you coming back.",
  },
];

export default function Landing() {
  const { cards } = useProgress();
  const started = Object.keys(cards).length > 0;

  return (
    <section className="view view-landing">
      <div className="landing-copy">
        <p className="eyebrow">HSK 1 – 6 · Mandarin Chinese</p>
        <h1 className="headline">
          Remember Mandarin.
          <br />
          <span className="accent">For good.</span>
        </h1>
        <p className="lede">
          Most new words are forgotten within a day. Zì Flash brings each one back right
          before it slips away, moving it into long-term memory faster than rereading lists.
        </p>
        <div className="cta-row">
          <Link to="/levels" className="btn btn-primary btn-big">
            {started ? "Continue memorizing" : "Start memorizing"} <span aria-hidden="true">→</span>
          </Link>
          {started ? (
            <Link to="/dashboard" className="btn btn-ghost btn-big">
              My progress
            </Link>
          ) : (
            <Link to="/how-to" className="btn btn-ghost btn-big">
              How it works
            </Link>
          )}
        </div>
        <ul className="features">
          {FEATURES.map((f) => (
            <li key={f.title}>
              <span className="feature-zh" aria-hidden="true">{f.zh}</span>
              <div>
                <strong>{f.title}</strong>
                <p>{f.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="landing-stage">
        <div className="stage-disc" aria-hidden="true" />
        <Suspense fallback={null}>
          <Hero3D />
        </Suspense>
      </div>
    </section>
  );
}
