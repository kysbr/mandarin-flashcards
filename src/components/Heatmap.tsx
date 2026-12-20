// GitHub-style activity calendar: one cell per day, darker green = more reviews.
import { useState, useSyncExternalStore } from "react";
import { addDays, formatDay, weekday, type DayKey } from "../lib/dates";
import type { Activity } from "../lib/streaks";

/** About six months on wider screens, three and a half on phones so every week fits without scrolling. */
const WIDE_WEEKS = 26;
const NARROW_WEEKS = 15;
const narrowQuery = window.matchMedia("(max-width: 560px)");
const useNarrow = () =>
  useSyncExternalStore(
    (l) => {
      narrowQuery.addEventListener("change", l);
      return () => narrowQuery.removeEventListener("change", l);
    },
    () => narrowQuery.matches,
  );
/** Upper bounds (inclusive) of each colour step after "none". */
const STEPS = [9, 24, 49, Infinity];
const stepFor = (n: number) => (n === 0 ? 0 : STEPS.findIndex((max) => n <= max) + 1);
const STEP_LABELS = ["No reviews", "1–9", "10–24", "25–49", "50+"];

export default function Heatmap({ activity, today }: { activity: Activity; today: DayKey }) {
  const [hover, setHover] = useState<{ day: DayKey; x: number; y: number } | null>(null);
  const WEEKS = useNarrow() ? NARROW_WEEKS : WIDE_WEEKS;

  // Columns are weeks (Sunday first), ending with the week containing today.
  const start = addDays(today, -(weekday(today) + (WEEKS - 1) * 7));
  const weeks: DayKey[][] = Array.from({ length: WEEKS }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)),
  );

  const monthLabels = weeks.map((week, i) => {
    const first = week[0];
    const prev = i > 0 ? weeks[i - 1][0] : null;
    return !prev || first.slice(5, 7) !== prev.slice(5, 7) ? formatDay(first, { month: "short" }) : "";
  });
  // A label needs about two columns of room: drop the first one if the next month starts right after it.
  if (monthLabels[0] && (monthLabels[1] || monthLabels[2])) monthLabels[0] = "";

  return (
    <div className="heatmap" onMouseLeave={() => setHover(null)}>
      {/* One CSS grid, filled column by column: a label column, then one column per week. */}
      <div
        className="heatmap-grid"
        style={{ gridTemplateColumns: `28px repeat(${WEEKS}, minmax(0, 1fr))` }}
        aria-label={`Daily reviews over the last ${WEEKS} weeks`}
        role="group"
      >
        {["", "", "Mon", "", "Wed", "", "Fri", ""].map((d, i) => (
          <span key={`label-${i}`} className="heatmap-day" aria-hidden="true">{d}</span>
        ))}
        {weeks.map((week, i) => [
          <span key={`m-${week[0]}`} className="heatmap-month" aria-hidden="true">{monthLabels[i]}</span>,
          ...week.map((day) => {
            const future = day > today;
            const n = activity[day] ?? 0;
            return (
              <span
                key={day}
                role={future ? undefined : "img"}
                className={`cell step-${future ? "future" : stepFor(n)} ${day === today ? "today" : ""}`}
                aria-label={future ? undefined : `${formatDay(day)}: ${n} reviews`}
                onMouseEnter={(e) => {
                  if (future) return setHover(null);
                  const r = e.currentTarget.getBoundingClientRect();
                  const box = e.currentTarget.closest(".heatmap")!.getBoundingClientRect();
                  setHover({ day, x: r.left - box.left + r.width / 2, y: r.top - box.top });
                }}
              />
            );
          }),
        ])}
      </div>

      {hover && (
        <div className="tooltip" style={{ left: hover.x, top: hover.y }} role="status">
          <strong>{activity[hover.day] ?? 0} reviews</strong>
          <span>{formatDay(hover.day, { weekday: "short", month: "short", day: "numeric" })}</span>
        </div>
      )}

      <div className="heatmap-legend">
        <span>Less</span>
        {STEP_LABELS.map((label, i) => (
          <span key={label} className={`cell step-${i}`} title={label} aria-label={label} />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
