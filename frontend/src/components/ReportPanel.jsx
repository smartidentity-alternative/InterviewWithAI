import { CheckCircle2, Clock, FileText, Mic, X } from "lucide-react";
import { EvaluationView } from "./ui";
import { formatDate, formatTime } from "../utils/format";

/* Full interview report. Works for both classic (questions[]) and voice
   (conversation[]) detail records returned by the existing detail endpoints. */
function ReportPanel({ loading, interview, onClose }) {
  if (loading) {
    return (
      <section className="card report-panel fade-up" aria-live="polite">
        <div className="empty-state">
          <span className="spinner spinner-lg" aria-hidden="true" />
          <p>Loading interview details…</p>
        </div>
      </section>
    );
  }

  if (!interview) return null;

  const isVoice = Boolean(interview.conversation);
  const questions = interview.questions || [];
  const conversation = interview.conversation || [];

  return (
    <section className="card report-panel fade-up">
      <header className="report-head">
        <div className="report-title">
          <span className={`activity-icon ${isVoice ? "voice" : "classic"}`}>
            {isVoice ? <Mic size={16} /> : <FileText size={16} />}
          </span>
          <div>
            <span className="eyebrow">Interview report</span>
            <h2>{interview.role}</h2>
            <p>
              {interview.experience} · {interview.difficulty}
            </p>
          </div>
        </div>

        <button type="button" className="icon-button" onClick={onClose} aria-label="Close report">
          <X size={18} />
        </button>
      </header>

      <div className="report-meta">
        <span className={`badge ${interview.status === "completed" ? "badge-success" : "badge-warning"}`}>
          {interview.status === "completed" && <CheckCircle2 size={13} />}
          {interview.status}
        </span>
        <span className="badge badge-neutral">
          <Clock size={13} /> {formatDate(interview.startedAt)}
        </span>
        <span className="badge badge-neutral">{isVoice ? "Voice interview" : "Classic interview"}</span>
        <span className="badge badge-neutral">
          {isVoice ? `${conversation.length} conversation turns` : `${questions.length} questions`}
        </span>
      </div>

      {isVoice ? (
        <>
          <div className="report-block">
            <h3>Conversation transcript</h3>

            {conversation.length === 0 ? (
              <p className="muted">No transcript was saved for this interview.</p>
            ) : (
              <div className="transcript">
                {conversation.map((item, index) => {
                  const isCandidate = item.speaker === "You";

                  return (
                    <div className={`bubble-row ${isCandidate ? "candidate" : "ai"}`} key={index}>
                      <div className="bubble">
                        <span className="bubble-speaker">
                          {item.speaker}
                          {item.createdAt && <time>{formatTime(item.createdAt)}</time>}
                        </span>
                        <p>{item.text}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="report-block">
            <h3>Final AI evaluation</h3>
            {interview.finalEvaluation ? (
              <EvaluationView value={interview.finalEvaluation} />
            ) : (
              <p className="muted">No final evaluation is available for this interview.</p>
            )}
          </div>
        </>
      ) : (
        <div className="report-block">
          <h3>Questions and answers</h3>

          {questions.length === 0 ? (
            <p className="muted">No questions were recorded for this interview.</p>
          ) : (
            <ol className="qa-list">
              {questions.map((item, index) => (
                <li className="qa-item" key={index}>
                  <span className="qa-number">Question {index + 1}</span>
                  <h4>{item.question}</h4>

                  <div className="qa-answer">
                    <span className="qa-label">Your answer</span>
                    <p>{item.answer || "No answer submitted."}</p>
                  </div>

                  <div className="qa-evaluation">
                    <span className="qa-label">AI evaluation</span>
                    <EvaluationView value={item.evaluation} />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </section>
  );
}

export default ReportPanel;
