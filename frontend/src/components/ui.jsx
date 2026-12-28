/* Shared presentational components. None of these call the API or invent data:
   they only render values that already exist in app state. */
import { useState } from "react";
import { humanize, isPrimitive } from "../utils/format";





/* Renders an arbitrary value without assuming its shape. */
export function FormattedValue({ value }) {
  if (value === null || value === undefined || value === "") {
    return <span className="muted">Not provided</span>;
  }

  if (isPrimitive(value)) {
    return <span className="value-text">{String(value)}</span>;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="muted">None</span>;

    if (value.every(isPrimitive)) {
      return (
        <div className="chip-row">
          {value.map((item, index) => (
            <span className="chip" key={`${item}-${index}`}>{String(item)}</span>
          ))}
        </div>
      );
    }

    return (
      <ul className="value-list">
        {value.map((item, index) => (
          <li key={index}>
            {isPrimitive(item) ? String(item) : <DataPreview data={item} nested />}
          </li>
        ))}
      </ul>
    );
  }

  return <DataPreview data={value} nested />;
}

/* Key/value list for any object, e.g. a resume analysis or a nested result. */
export function DataPreview({ data, nested = false }) {
  if (data === null || data === undefined) return null;

  if (isPrimitive(data)) {
    return <span className="value-text">{String(data)}</span>;
  }

  if (typeof data !== "object") return null;

  const entries = Object.entries(data);
  if (entries.length === 0) return <span className="muted">No details</span>;

  return (
    <dl className={`data-preview ${nested ? "nested" : ""}`}>
      {entries.map(([key, value]) => (
        <div className="data-row" key={key}>
          <dt>{humanize(key)}</dt>
          <dd>
            <FormattedValue value={value} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

const SUMMARY_KEY = /score|technical|communication|verdict/i;

/* Renders an evaluation exactly as the backend returned it: plain text stays
   as text, objects become sections. Summary-like keys (score, technical,
   communication, verdict) are promoted to the top, but only if they exist. */
export function EvaluationView({ value }) {
  if (value === null || value === undefined || value === "") {
    return <p className="muted">No evaluation is available for this interview.</p>;
  }

  if (typeof value === "string") {
    return <div className="evaluation-text">{value}</div>;
  }

  if (typeof value !== "object") {
    return <div className="evaluation-text">{String(value)}</div>;
  }

  const entries = Object.entries(value);
  const isSummaryTile = ([key, v]) =>
    SUMMARY_KEY.test(key) && isPrimitive(v) && String(v).length <= 24;
  const summary = entries.filter(isSummaryTile);
  const sections = entries.filter((entry) => !isSummaryTile(entry));

  return (
    <div className="evaluation-view">
      {summary.length > 0 && (
        <div className="score-tiles">
          {summary.map(([key, v]) => (
            <div className="score-tile" key={key}>
              <span>{humanize(key)}</span>
              <strong>{String(v)}</strong>
            </div>
          ))}
        </div>
      )}

      {sections.map(([key, v]) => (
        <section className="evaluation-section" key={key}>
          <h4>{humanize(key)}</h4>
          {typeof v === "string" ? (
            <div className="evaluation-text">{v}</div>
          ) : (
            <FormattedValue value={v} />
          )}
        </section>
      ))}
    </div>
  );
}

/* Count of interviews per month for the last six months, from real startedAt /
   createdAt dates. Bars are sized relative to the largest real month. */
export function ActivityChart({ items = [], title = "Sessions over time", subtitle = "Last six months" }) {
  const [now] = useState(() => new Date());
  const months = Array.from({ length: 6 }, (_, index) => {
    const start = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    const count = items.filter((item) => {
      const date = new Date(item.startedAt || item.createdAt);
      return !Number.isNaN(date.getTime()) && date >= start && date < end;
    }).length;

    return {
      key: `${start.getFullYear()}-${start.getMonth()}`,
      label: start.toLocaleString([], { month: "short" }),
      count,
    };
  });

  const max = Math.max(...months.map((m) => m.count), 1);
  const total = months.reduce((sum, m) => sum + m.count, 0);

  return (
    <div className="card chart-card">
      <div className="chart-head">
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
        <span className="badge badge-neutral">{total} total</span>
      </div>

      <div className="chart-bars" role="img" aria-label={`${total} sessions in the last six months`}>
        {months.map((month) => (
          <div className="chart-col" key={month.key}>
            <span className="chart-value">{month.count}</span>
            <div className="chart-track">
              <div
                className="chart-fill"
                style={{ height: month.count ? `${Math.max((month.count / max) * 100, 8)}%` : "0%" }}
              />
            </div>
            <span className="chart-label">{month.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
