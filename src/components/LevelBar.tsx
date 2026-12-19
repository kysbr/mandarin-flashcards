// One horizontal bar per level: mastered → learned → learning → new.
import { useState } from "react";
import type { LevelStats } from "../lib/srs";

const SEGMENTS = [
  { key: "mastered", label: "Mastered", hint: "remembered after 2+ weeks" },
  { key: "learned", label: "Learned", hint: "remembered for a few days" },
  { key: "learning", label: "Learning", hint: "seen, still settling in" },
  { key: "fresh", label: "New", hint: "not seen yet" },
] as const;

export function LevelBarLegend() {
  return (
    <div className="bar-legend">
      {SEGMENTS.map((s) => (
        <span key={s.key}>
          <i className={`swatch seg-${s.key}`} /> {s.label}
        </span>
      ))}
    </div>
  );
}

export default function LevelBar({ stats, label }: { stats: LevelStats; label: string }) {
  const [hover, setHover] = useState<string | null>(null);
  const summary = `${label}: ${stats.mastered} mastered, ${stats.learned} learned, ${stats.learning} learning, ${stats.fresh} new of ${stats.total}`;

  return (
    <div className="level-bar" role="img" aria-label={summary} onMouseLeave={() => setHover(null)}>
      {SEGMENTS.map((s) =>
        stats[s.key] > 0 ? (
          <span
            key={s.key}
            className={`seg seg-${s.key}`}
            style={{ flex: `${stats[s.key]} 1 0` }}
            onMouseEnter={() => setHover(s.key)}
          >
            {hover === s.key && (
              <span className="tooltip tooltip-bar">
                <strong>{stats[s.key]} {s.label.toLowerCase()}</strong>
                <span>{s.hint}</span>
              </span>
            )}
          </span>
        ) : null,
      )}
    </div>
  );
}
