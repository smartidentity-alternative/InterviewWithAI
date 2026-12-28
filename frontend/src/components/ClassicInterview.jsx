import { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  FileText,
  FileUp,
  Mic,
  MicOff,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Square,
} from "lucide-react";
import { DataPreview, EvaluationView } from "./ui";
import { formatDate } from "../utils/format";

const STEPS = ["Setup & resume", "Question", "Your answer", "Evaluation"];

function ClassicInterview({
  role,
  setRole,
  experience,
  setExperience,
  difficulty,
  setDifficulty,
  resumeFile,
  resumeAnalysis,
  resumeStatus,
  loadingResume,
  handleFileChange,
  handleResumeUpload,
  loadingQuestion,
  generateQuestion,
  question,
  answerType,
  setAnswerType,
  language,
  setLanguage,
  answer,
  setAnswer,
  evaluation,
  loadingEvaluation,
  evaluateAnswer,
  nextQuestion,
  finishInterview,
  interviewId,
  startListening,
  stopListening,
  isListening,
  voiceSupport,
  classicInterviews = [],
  loadingHistory,
  fetchInterviewHistory,
  loadingDetails,
  fetchInterviewDetails,
}) {
  const [dragging, setDragging] = useState(false);
  const [historyQuery, setHistoryQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const activeStep = evaluation ? 4 : question ? 3 : resumeAnalysis ? 2 : 1;

  const statuses = useMemo(
    () => [...new Set(classicInterviews.map((item) => item.status).filter(Boolean))],
    [classicInterviews]
  );

  const filteredHistory = useMemo(() => {
    const query = historyQuery.trim().toLowerCase();

    return classicInterviews.filter((item) => {
      const matchesQuery =
        !query ||
        [item.role, item.experience, item.difficulty]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));

      const matchesStatus = statusFilter === "all" || item.status === statusFilter;

      return matchesQuery && matchesStatus;
    });
  }, [classicInterviews, historyQuery, statusFilter]);

  const onDrop = (event) => {
    event.preventDefault();
    setDragging(false);

    const file = event.dataTransfer?.files?.[0];
    if (!file) return;

    handleFileChange({ target: { files: [file], value: "" } });
  };

  return (
    <div className="page classic-page">
      <header className="page-header fade-up">
        <div>
          <span className="eyebrow">Classic interview</span>
          <h1>Text-based practice</h1>
          <p>Upload your resume, answer AI-generated questions in writing and review each evaluation.</p>
        </div>
      </header>

      <ol className="stepper" aria-label="Interview progress">
        {STEPS.map((label, index) => {
          const number = index + 1;
          const state = number < activeStep ? "done" : number === activeStep ? "current" : "upcoming";

          return (
            <li className={`stepper-item ${state}`} key={label}>
              <span className="stepper-dot">
                {state === "done" ? <Check size={14} /> : number}
              </span>
              <span className="stepper-label">{label}</span>
            </li>
          );
        })}
      </ol>

      <div className="classic-grid">
        {/* ---------- Setup ---------- */}
        <section className="card setup-panel">
          <div className="panel-title">
            <span className="step-badge">01</span>
            <div>
              <h2>Configure your interview</h2>
              <p>Choose the role you are preparing for and share your resume.</p>
            </div>
          </div>

          <div className="form-stack">
            <div className="field">
              <label className="field-label" htmlFor="classic-role">Job role</label>
              <input
                id="classic-role"
                className="field-input"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Python Developer"
              />
            </div>

            <div className="form-row">
              <div className="field">
                <label className="field-label" htmlFor="classic-experience">Experience</label>
                <select
                  id="classic-experience"
                  className="field-input"
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                >
                  <option>Fresher</option>
                  <option>0-1 Years</option>
                  <option>1-3 Years</option>
                  <option>3-5 Years</option>
                  <option>5+ Years</option>
                </select>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="classic-difficulty">Difficulty</label>
                <select
                  id="classic-difficulty"
                  className="field-input"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                >
                  <option>Easy</option>
                  <option>Medium</option>
                  <option>Hard</option>
                </select>
              </div>
            </div>

            <div className="field">
              <span className="field-label">Resume (PDF or DOCX, up to 5 MB)</span>

              <label
                className={`dropzone ${dragging ? "dragging" : ""} ${resumeFile ? "has-file" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
              >
                <input
                  type="file"
                  accept=".pdf,.docx"
                  onChange={handleFileChange}
                  className="visually-hidden"
                />
                <span className="dropzone-icon"><FileUp size={22} /></span>
                <strong>{resumeFile ? resumeFile.name : "Drag your resume here"}</strong>
                <span>{resumeFile ? "Click to choose a different file" : "or click to browse your files"}</span>
              </label>
            </div>

            <div className="button-row">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleResumeUpload}
                disabled={!resumeFile || loadingResume}
              >
                {loadingResume ? <><span className="spinner" aria-hidden="true" /> Analyzing resume…</> : "Analyze resume"}
              </button>
            </div>

            {resumeStatus && (
              <div className="alert alert-success" role="status">
                <CheckCircle2 size={18} className="alert-icon" />
                <span>{resumeStatus}</span>
              </div>
            )}

            {resumeAnalysis && (
              <div className="analysis-preview">
                <h3>Resume analysis preview</h3>
                <DataPreview data={resumeAnalysis} />
              </div>
            )}

            <button
              type="button"
              className="btn btn-primary btn-lg btn-block"
              onClick={generateQuestion}
              disabled={loadingQuestion || loadingResume || !role.trim() || !resumeAnalysis}
            >
              {loadingQuestion ? (
                <><span className="spinner" aria-hidden="true" /> Generating question…</>
              ) : (
                <>Generate interview question <ArrowRight size={18} /></>
              )}
            </button>
          </div>
        </section>

        {/* ---------- Practice ---------- */}
        <section className="card practice-panel">
          {!question ? (
            <div className="empty-state practice-empty">
              <span className="empty-state-icon"><Sparkles size={22} /></span>
              <h3>Your question will appear here</h3>
              <p>Upload and analyze your resume, then generate a question to begin.</p>
            </div>
          ) : (
            <>
              <div className="panel-title split">
                <div className="panel-title-group">
                  <span className="step-badge">02</span>
                  <div>
                    <h2>Interviewer question</h2>
                    <p>Read carefully, then write your answer below.</p>
                  </div>
                </div>
                <span className="badge badge-violet">{difficulty}</span>
              </div>

              <div className="question-box">
                <span className="question-label"><FileText size={14} /> AI interviewer</span>
                <h3>{question}</h3>
              </div>

              <div className="step-badge-row">
                <span className="step-badge">03</span>
                <h3>Submit your answer</h3>
              </div>

              <div className="form-row">
                <div className="field">
                  <label className="field-label" htmlFor="answer-type">Answer category</label>
                  <select
                    id="answer-type"
                    className="field-input"
                    value={answerType}
                    onChange={(e) => setAnswerType(e.target.value)}
                  >
                    <option value="technical">Technical</option>
                    <option value="coding">Coding</option>
                    <option value="hr">HR / Behavioral</option>
                  </select>
                </div>

                {answerType === "coding" && (
                  <div className="field">
                    <label className="field-label" htmlFor="answer-language">Programming language</label>
                    <select
                      id="answer-language"
                      className="field-input"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                    >
                      <option>Python</option>
                      <option>Java</option>
                      <option>JavaScript</option>
                      <option>C++</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="voice-controls">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={startListening}
                  disabled={!voiceSupport.speechRecognition || isListening}
                >
                  <Mic size={16} /> {isListening ? "Listening…" : "Start speaking"}
                </button>

                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={stopListening}
                  disabled={!isListening}
                >
                  <Square size={14} /> Stop recording
                </button>

                {isListening ? (
                  <span className="mic-state live"><span className="status-dot" /> Mic on</span>
                ) : (
                  <span className="mic-state"><MicOff size={14} /> Mic off</span>
                )}
              </div>

              <div className="field">
                <label className="field-label" htmlFor="answer-text">Your answer</label>
                <textarea
                  id="answer-text"
                  className="field-input"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Type your answer here, or use the microphone…"
                  rows={7}
                />
              </div>

              <div className="action-row">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={evaluateAnswer}
                  disabled={loadingEvaluation || !answer.trim() || !!evaluation}
                >
                  {loadingEvaluation ? (
                    <><span className="spinner" aria-hidden="true" /> Evaluating…</>
                  ) : (
                    <>Evaluate my answer <ArrowRight size={16} /></>
                  )}
                </button>

                <button type="button" className="btn btn-secondary" onClick={nextQuestion}>
                  <RotateCcw size={15} /> New question
                </button>

                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={finishInterview}
                  disabled={!interviewId || loadingEvaluation || loadingQuestion}
                >
                  Finish interview
                </button>
              </div>

              {evaluation && (
                <div className="evaluation-panel">
                  <div className="panel-title">
                    <span className="result-icon"><Check size={18} /></span>
                    <div>
                      <h2>Your AI evaluation</h2>
                      <p>Review your performance and identify what to improve.</p>
                    </div>
                  </div>

                  <EvaluationView value={evaluation} />

                  <button type="button" className="btn btn-secondary" onClick={nextQuestion}>
                    Practice another question
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* ---------- History ---------- */}
      <section className="section">
        <div className="section-head">
          <div>
            <span className="eyebrow">Your activity</span>
            <h2>Classic interview history</h2>
            <p>Revisit your previous text-based sessions and their reports.</p>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={fetchInterviewHistory}
            disabled={loadingHistory}
          >
            <RefreshCw size={15} className={loadingHistory ? "spin" : ""} />
            {loadingHistory ? "Loading" : "Refresh"}
          </button>
        </div>

        {classicInterviews.length > 0 && (
          <div className="history-toolbar">
            <div className="search-field">
              <Search size={16} aria-hidden="true" />
              <input
                className="field-input"
                type="search"
                placeholder="Search by role, experience or difficulty"
                value={historyQuery}
                onChange={(e) => setHistoryQuery(e.target.value)}
                aria-label="Search interview history"
              />
            </div>

            <div className="filter-chips" role="group" aria-label="Filter by status">
              {["all", ...statuses].map((status) => (
                <button
                  key={status}
                  type="button"
                  className={`filter-chip ${statusFilter === status ? "active" : ""}`}
                  onClick={() => setStatusFilter(status)}
                  aria-pressed={statusFilter === status}
                >
                  {status === "all" ? "All" : status}
                </button>
              ))}
            </div>
          </div>
        )}

        {loadingHistory ? (
          <div className="card empty-state">
            <span className="spinner spinner-lg" aria-hidden="true" />
            <p>Loading interview history…</p>
          </div>
        ) : classicInterviews.length === 0 ? (
          <div className="card empty-state">
            <span className="empty-state-icon"><FileText size={22} /></span>
            <h3>No classic interviews yet</h3>
            <p>Your completed and in-progress sessions will appear here.</p>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="card empty-state">
            <h3>No matching interviews</h3>
            <p>Try a different search term or status filter.</p>
          </div>
        ) : (
          <div className="history-grid">
            {filteredHistory.map((interview) => (
              <article className="card history-card" key={interview.interviewId}>
                <div className="history-card-head">
                  <span className="activity-icon classic"><FileText size={16} /></span>
                  <span className={`badge ${interview.status === "completed" ? "badge-success" : "badge-warning"}`}>
                    {interview.status}
                  </span>
                </div>

                <h3>{interview.role}</h3>
                <p>{interview.experience} · {interview.difficulty}</p>

                <dl className="history-meta">
                  <div>
                    <dt>Questions</dt>
                    <dd>{interview.totalQuestions ?? 0}</dd>
                  </div>
                  <div>
                    <dt>Date</dt>
                    <dd>{formatDate(interview.startedAt)}</dd>
                  </div>
                </dl>

                <button
                  type="button"
                  className="btn btn-secondary btn-block"
                  onClick={() => fetchInterviewDetails(interview.interviewId)}
                  disabled={loadingDetails}
                >
                  <Eye size={15} /> View report
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default ClassicInterview;
