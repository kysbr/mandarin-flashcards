import { Link, NavLink } from "react-router-dom";
import AccountMenu from "./AccountMenu";
import { dayKey } from "../lib/dates";
import { useProgress } from "../lib/store";
import { currentStreak, practicedToday } from "../lib/streaks";

export function Flame({ lit = true }: { lit?: boolean }) {
  return (
    <svg className={`flame ${lit ? "lit" : ""}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2c.6 3.2 3.6 4.9 4.9 7.6 1.6 3.4.3 7.7-3.3 9.6-.3.2-.7.3-1 .4 1.2-1.2 1.6-3 .9-4.6-.5-1.1-1.5-1.9-2-3-.2 1.3-.9 2.2-1.6 3-.9 1-1.4 2.4-1 3.7.1.4.3.7.5 1-.6-.2-1.1-.5-1.6-.8C4.3 17 3.6 12.2 6 9.1c.3 1.1 1 2 1.9 2.6C7.3 8 9.6 4.4 12 2z" />
    </svg>
  );
}

export default function TopBar() {
  const { activity } = useProgress();
  const today = dayKey();
  const streak = currentStreak(activity, today);
  const safe = practicedToday(activity, today);

  return (
    <header className="topbar">
      <Link to="/" className="logo" aria-label="Zì Flash home">
        <span className="logo-zh">字</span> <span className="logo-text">Zì Flash</span>
      </Link>
      <nav className="topnav">
        <NavLink to="/levels">Levels</NavLink>
        <NavLink to="/dashboard">Dashboard</NavLink>
        <NavLink to="/how-to">How to</NavLink>
        <Link
          to="/dashboard"
          className={`streak-chip ${safe ? "safe" : ""}`}
          title={safe ? "You've practised today" : "Practise today to keep your streak"}
          aria-label={`${streak} day streak`}
        >
          <Flame lit={safe} />
          {streak}
        </Link>
        <AccountMenu />
      </nav>
    </header>
  );
}
