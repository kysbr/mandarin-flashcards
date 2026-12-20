import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { INTERVALS } from "../lib/srs";
import { canSpeak } from "../lib/speech";

// Three.js is heavy; load the staircase after the page text.
const StairsScene = lazy(() => import("../components/StairsScene"));

const schedule = INTERVALS.filter((d) => d > 0).join(", ");

const STEPS = [
  {
    title: "Pick a level",
    text: "Choose the HSK level that fits you. Not sure? Start at HSK 1: words you already know will move up quickly.",
  },
  {
    title: "Look, say it, then flip",
    text: canSpeak
      ? "Read the character and say the word out loud. Then tap the card (or press Space) to check the meaning. Tap the speaker to hear it."
      : "Read the character and say the word out loud. Then tap the card (or press Space) to check the meaning.",
  },
  {
    title: "Answer honestly",
    text: "Press “Got it” only if you knew the word before flipping. Otherwise press “Still learning”. Honest answers keep your review schedule right.",
  },
  {
    title: "Missed words come back",
    text: "A word you miss returns a few cards later in the same session, so you see it again while it's still fresh.",
  },
  {
    title: "Come back tomorrow",
    text: `Each word returns just before you'd forget it: after ${schedule} days. Words that are due always come first.`,
  },
  {
    title: "Keep your streak",
    text: "Answer at least one card a day to keep your streak going. The dashboard shows your streak and how many words you've learned.",
  },
];

const STAGES = [
  { key: "fresh", name: "New", text: "You haven't seen it yet." },
  { key: "learning", name: "Learning", text: "You've seen it, but it hasn't stuck yet." },
  { key: "learned", name: "Learned", text: "You've remembered it across a few days." },
  { key: "mastered", name: "Mastered", text: "You still remembered it after two weeks or more." },
];

const KEYS: [string, string][] = [
  ["Space", "Flip the card"],
  ["2", "Got it"],
  ["1", "Still learning"],
  ["←  →", "Previous / next card"],
  ...(canSpeak ? ([["S", "Hear the word"]] as [string, string][]) : []),
];

const TIPS = [
  { zh: "说", title: "Say it out loud", text: "Speaking the word uses more of your memory than reading it silently." },
  { zh: "藏", title: "Hide the pinyin", text: "Once a level feels easy, turn on “Hide pinyin” so you have to recall the sound too." },
  { zh: "短", title: "Short and daily", text: "Ten minutes every day works better than an hour once a week." },
  { zh: "错", title: "Practise what you missed", text: "After a set, use “Practise missed” for one more round on the words you got wrong." },
];

export default function HowTo() {
  // The stair the mascot is standing on (1–6), mirrored by the step cards below.
  const [activeStep, setActiveStep] = useState(0);

  return (
    <section className="view view-howto">
      <div className="section-head">
        <p className="eyebrow">How to</p>
        <h2 className="section-title">How to use Zì Flash</h2>
        <p className="lede">
          A few minutes a day is enough. Here's how a session works, and why it helps you remember.
        </p>
      </div>

      <div className="howto-climb">
        <div className="stairs-stage">
          <Suspense fallback={null}>
            <StairsScene onStep={setActiveStep} />
          </Suspense>
        </div>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={s.title} className={`step ${activeStep === i + 1 ? "is-active" : ""}`}>
              <span className="step-num" aria-hidden="true">{i + 1}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="howto-grid">
        <div className="panel">
          <div className="panel-head">
            <h3>How a word moves up</h3>
          </div>
          <ol className="stages">
            {STAGES.map((s) => (
              <li key={s.key}>
                <i className={`swatch seg-${s.key}`} aria-hidden="true" />
                <div>
                  <strong>{s.name}</strong>
                  <span>{s.text}</span>
                </div>
              </li>
            ))}
          </ol>
          <p className="panel-note">Press “Still learning” on any word and it goes back to Learning.</p>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h3>Keyboard shortcuts</h3>
          </div>
          <table className="keys-table">
            <tbody>
              {KEYS.map(([k, action]) => (
                <tr key={k}>
                  <td><kbd>{k}</kbd></td>
                  <td>{action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <h3 className="howto-subtitle">Tips to remember faster</h3>
      <ul className="features tips">
        {TIPS.map((t) => (
          <li key={t.title}>
            <span className="feature-zh" aria-hidden="true">{t.zh}</span>
            <div>
              <strong>{t.title}</strong>
              <p>{t.text}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="panel faq">
        <div className="panel-head">
          <h3>Good to know</h3>
        </div>
        <dl>
          <dt>Where is my progress saved?</dt>
          <dd>
            In this browser, with no account needed. If you switch to another device or clear your browser data,
            you'll start fresh.
          </dd>
          <dt>Do I have to finish a set?</dt>
          <dd>No. Every answer is saved as you go, so you can stop at any time.</dd>
          <dt>Does practising missed words change my schedule?</dt>
          <dd>No. Only your first answer to a word in a set counts, so extra practice can't skew your progress.</dd>
        </dl>
      </div>

      <div className="howto-cta">
        <Link to="/levels" className="btn btn-primary btn-big">Start memorizing →</Link>
        <Link to="/dashboard" className="btn btn-ghost btn-big">See my progress</Link>
      </div>
    </section>
  );
}
