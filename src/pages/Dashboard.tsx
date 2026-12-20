import { Link, useLocation } from "react-router-dom";
import Heatmap from "../components/Heatmap";
import LevelBar, { LevelBarLegend } from "../components/LevelBar";
import { Flame } from "../components/TopBar";
import { LEVELS } from "../data/words";
import { addDays, dayKey } from "../lib/dates";
import { levelStats, levelWords } from "../lib/srs";
import { resetProgress, useProgress } from "../lib/store";
import { currentStreak, longestStreak, practicedToday } from "../lib/streaks";
import { useAuth } from "../lib/auth";
import { accountsEnabled } from "../lib/supabase";

export default function Dashboard() {
  const { cards, activity } = useProgress();
  const { status, account } = useAuth();
  const notice = (useLocation().state as { notice?: string } | null)?.notice;
  const today = dayKey();

  const streak = currentStreak(activity, today);
  const best = longestStreak(activity);
  const safe = practicedToday(activity, today);

  const levels = LEVELS.map((lvl) => ({ lvl, stats: levelStats(levelWords(lvl), cards, today) }));
  const totals = levels.reduce(
    (t, { stats: s }) => ({
      known: t.known + s.learned + s.mastered,
      started: t.started + s.total - s.fresh,
      mastered: t.mastered + s.mastered,
      due: t.due + s.due,
      total: t.total + s.total,
    }),
    { known: 0, started: 0, mastered: 0, due: 0, total: 0 },
  );
  const reviewsThisWeek = Array.from({ length: 7 }, (_, i) => activity[addDays(today, -i)] ?? 0).reduce((a, b) => a + b, 0);

  // Suggest the level with the most words due; otherwise the first one still in progress.
  const mostDue = levels.reduce((a, b) => (b.stats.due > a.stats.due ? b : a));
  const next =
    mostDue.stats.due > 0
      ? mostDue
      : levels.find(({ stats: s }) => s.fresh > 0 || s.learning > 0) ?? levels[0];

  const empty = Object.keys(cards).length === 0;

  return (
    <section className="view view-dashboard">
      <div className="dash-head">
        <div>
          <p className="eyebrow">Dashboard</p>
          <h2 className="section-title">Your progress</h2>
        </div>
        <Link to={`/study/${next.lvl.id}`} className="btn btn-primary">
          {next.stats.due > 0 ? `Review ${next.stats.due} due in ${next.lvl.name}` : `Study ${next.lvl.name}`} →
        </Link>
      </div>

      {notice && <p className="auth-alert ok dash-notice" role="status">{notice}</p>}

      {accountsEnabled && status === "guest" && (
        <div className="guest-banner">
          <span className="feature-zh" aria-hidden="true">存</span>
          <p>
            <strong>You're studying as a guest.</strong> Your progress is saved in this browser only.
            Create a free account to keep it safe and study on any device.
          </p>
          <div className="guest-actions">
            <Link to="/signup" state={{ from: "/dashboard" }} className="btn btn-primary btn-small">Create account</Link>
            <Link to="/login" state={{ from: "/dashboard" }} className="btn btn-ghost btn-small">Log in</Link>
          </div>
        </div>
      )}

      {!safe && (
        <p className={`streak-nudge ${streak > 0 ? "at-risk" : ""}`}>
          <Flame lit={false} />
          {streak > 0
            ? `Practise today to keep your ${streak} day streak going.`
            : "Answer one card today to start a streak."}
        </p>
      )}

      <div className="kpi-row">
        <div className="kpi kpi-streak">
          <span className="kpi-label">Current streak</span>
          <span className="kpi-value">
            <Flame lit={safe} /> {streak}
            <small>{streak === 1 ? "day" : "days"}</small>
          </span>
          <span className="kpi-sub">{safe ? "Safe for today" : "Not practised yet today"}</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Longest streak</span>
          <span className="kpi-value">{best}<small>{best === 1 ? "day" : "days"}</small></span>
          <span className="kpi-sub">Personal best</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Words learned</span>
          <span className="kpi-value">{totals.known}<small>/ {totals.total}</small></span>
          <span className="kpi-sub">{totals.started} started · {totals.mastered} mastered</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Due today</span>
          <span className="kpi-value">{totals.due}</span>
          <span className="kpi-sub">{reviewsThisWeek} reviews in the last 7 days</span>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h3>Daily activity</h3>
          <span className="panel-note">Each square is a day. Darker means more cards reviewed.</span>
        </div>
        <Heatmap activity={activity} today={today} />
      </div>

      <div className="panel">
        <div className="panel-head">
          <h3>Words by level</h3>
          <LevelBarLegend />
        </div>
        <ul className="level-rows">
          {levels.map(({ lvl, stats: s }) => (
            <li key={lvl.id}>
              <span className="row-name">{lvl.name}</span>
              <LevelBar stats={s} label={lvl.name} />
              <span className="row-count">
                {s.learned + s.mastered}/{s.total}
              </span>
              <Link to={`/study/${lvl.id}`} className={`row-action ${s.due > 0 ? "has-due" : ""}`}>
                {s.due > 0 ? `${s.due} due` : s.fresh === s.total ? "Start" : "Study"}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="dash-foot">
        <p>
          {account
            ? `Progress is saved to your account (${account.email}).`
            : `Progress is saved in this browser. ${empty ? "Nothing to reset yet." : "Clearing your browser data will erase it."}`}
        </p>
        {!empty && (
          <button
            className="link-button"
            onClick={() => {
              const where = account ? " on every device signed in to your account" : "";
              if (confirm(`Reset all progress and streaks${where}? This can't be undone.`)) resetProgress();
            }}
          >
            Reset progress
          </button>
        )}
      </div>
    </section>
  );
}
