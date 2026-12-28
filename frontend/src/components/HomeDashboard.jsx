import { useState } from "react";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Layers,
  Mic,
  RefreshCw,
  Sparkles,
  Clock,
} from "lucide-react";
import { ActivityChart, EvaluationView } from "./ui";
import { formatDate } from "../utils/format";

function HomeDashboard({
  currentUser,
  interviews = [],
  loadingHistory,
  onRefresh,
  onOpenClassic,
  onOpenVoice
}) {
  const [expandedReportId, setExpandedReportId] = useState(null);

  const classicInterviews = interviews.filter(
    (item) => (item.interviewType || "classic") === "classic"
  );
  const voiceInterviews = interviews.filter(
    (item) => item.interviewType === "voice"
  );
  const totalInterviews = interviews.length;

  const completedInterviews = interviews.filter(
    (item) => item.status === "completed"
  ).length;

  const totalQuestions = interviews.reduce(
    (total, item) => total + (item.totalQuestions || 0),
    0
  );

  const completionRate = totalInterviews
    ? Math.round((completedInterviews / totalInterviews) * 100)
    : 0;

  const recentInterviews = interviews.slice(0, 4);
  const firstName = (currentUser?.name || "").trim().split(" ")[0];

  const stats = [
    { label: "Total interviews", value: totalInterviews, icon: Layers, tone: "violet" },
    { label: "Completed", value: completedInterviews, icon: CheckCircle2, tone: "green" },
    { label: "Classic sessions", value: classicInterviews.length, icon: FileText, tone: "blue" },
    { label: "Voice sessions", value: voiceInterviews.length, icon: Mic, tone: "violet" },
    { label: "Questions practiced", value: totalQuestions, icon: Sparkles, tone: "amber" },
  ];

  return (
    <div className="page dashboard-page">
      <section className="welcome-banner fade-up">
        <div>
          <span className="eyebrow">Your interview workspace</span>
          <h1>Welcome back{firstName ? `, ${firstName}` : ""}</h1>
          <p>Build confidence, sharpen your answers and prepare for your next interview.</p>
        </div>

        <div className="completion-meter" aria-label={`Completion rate ${completionRate} percent`}>
          <svg viewBox="0 0 36 36" aria-hidden="true">
            <path className="meter-track" pathLength={100} d="M18 2.5 a 15.5 15.5 0 0 1 0 31 a 15.5 15.5 0 0 1 0 -31" />
            <path
              className="meter-fill"
              pathLength={100}
              strokeDasharray={`${completionRate}, 100`}
              d="M18 2.5 a 15.5 15.5 0 0 1 0 31 a 15.5 15.5 0 0 1 0 -31"
            />
          </svg>
          <div>
            <strong>{loadingHistory ? "…" : `${completionRate}%`}</strong>
            <span>Completion</span>
          </div>
        </div>
      </section>

      <section className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div className="card stat-card" key={stat.label}>
              <span className={`stat-icon tone-${stat.tone}`}>
                <Icon size={18} />
              </span>
              <div>
                <p>{stat.label}</p>
                <strong>{loadingHistory ? "—" : stat.value}</strong>
              </div>
            </div>
          );
        })}
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <span className="eyebrow">Get started</span>
            <h2>Choose your interview mode</h2>
            <p>Practice by typing your answers, or talk through them out loud.</p>
          </div>
        </div>

        <div className="mode-grid">
          <article className="card mode-card">
            <span className="mode-icon classic"><FileText size={22} /></span>
            <span className="badge badge-neutral">Text-based practice</span>
            <h3>Classic Interview</h3>
            <p>Answer AI-generated questions in writing and receive a structured evaluation for each one.</p>

            <ul className="check-list">
              <li><CheckCircle2 size={16} /> Resume-based questions</li>
              <li><CheckCircle2 size={16} /> Technical, coding and HR rounds</li>
              <li><CheckCircle2 size={16} /> AI-powered answer evaluation</li>
            </ul>

            <button type="button" className="btn btn-primary btn-block" onClick={onOpenClassic}>
              Start classic interview <ArrowRight size={16} />
            </button>
          </article>

          <article className="card mode-card">
            <span className="mode-icon voice"><Mic size={22} /></span>
            <span className="badge badge-neutral">Conversational practice</span>
            <h3>AI Voice Interview</h3>
            <p>Speak with an AI interviewer that listens, responds and asks natural follow-up questions.</p>

            <ul className="check-list">
              <li><CheckCircle2 size={16} /> Real-time voice conversation</li>
              <li><CheckCircle2 size={16} /> Live transcript as you speak</li>
              <li><CheckCircle2 size={16} /> Full evaluation after the session</li>
            </ul>

            <button type="button" className="btn btn-primary btn-block" onClick={onOpenVoice}>
              Start voice interview <ArrowRight size={16} />
            </button>
          </article>
        </div>
      </section>

      <section className="dashboard-grid">
        <ActivityChart items={interviews} />

        <div className="card recent-card">
          <div className="recent-head">
            <div>
              <h3>Recent activity</h3>
              <p>Your latest sessions</p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onRefresh}
              disabled={loadingHistory}
            >
              <RefreshCw size={15} className={loadingHistory ? "spin" : ""} />
              {loadingHistory ? "Loading" : "Refresh"}
            </button>
          </div>

          {loadingHistory ? (
            <div className="empty-state">
              <span className="spinner spinner-lg" aria-hidden="true" />
              <p>Loading your interview activity…</p>
            </div>
          ) : recentInterviews.length === 0 ? (
            <div className="empty-state">
              <span className="empty-state-icon"><BarChart3 size={22} /></span>
              <h3>No interviews yet</h3>
              <p>Start your first interview to see your activity here.</p>
            </div>
          ) : (
            <ul className="activity-list">
              {recentInterviews.map((item) => {
                const isVoice = item.interviewType === "voice";
                const isExpanded = expandedReportId === item.interviewId;

                return (
                  <li className="activity-item" key={item.interviewId}>
                    <div className="activity-row">
                      <span className={`activity-icon ${isVoice ? "voice" : "classic"}`}>
                        {isVoice ? <Mic size={16} /> : <FileText size={16} />}
                      </span>

                      <div className="activity-info">
                        <h4>{item.role}</h4>
                        <p>
                          {isVoice ? "Voice" : "Classic"} · {item.experience} · {item.difficulty}
                        </p>
                        <small>
                          <Clock size={12} /> {item.startedAt ? formatDate(item.startedAt) : "Date unavailable"}
                          {!isVoice && ` · ${item.totalQuestions || 0} questions`}
                        </small>
                      </div>

                      <span className={`badge ${item.status === "completed" ? "badge-success" : "badge-warning"}`}>
                        {item.status}
                      </span>

                      {isVoice && item.status === "completed" && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setExpandedReportId(isExpanded ? null : item.interviewId)}
                          aria-expanded={isExpanded}
                        >
                          {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                          {isExpanded ? "Hide report" : "View report"}
                        </button>
                      )}
                    </div>

                    {isVoice && isExpanded && (
                      <div className="inline-report">
                        <h4>Final interview evaluation</h4>
                        {item.finalEvaluation ? (
                          <EvaluationView value={item.finalEvaluation} />
                        ) : (
                          <p className="muted">Evaluation report is not available for this interview.</p>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <footer className="page-footer">
        InterviewArena AI · Practice. Improve. Succeed.
      </footer>
    </div>
  );
}

export default HomeDashboard;
