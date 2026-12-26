
import React from "react";
import "../Dashboard.css";

function HomeDashboard({
  currentUser,
  interviews = [],
  loadingHistory,
  onRefresh,
  onOpenClassic,
  onOpenVoice
}) {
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

  const recentInterviews = interviews.slice(0, 4);

  return (
    <main className="dashboard-container">
      <section className="dashboard-welcome">
        <div>
          <span className="dashboard-eyebrow">
            YOUR INTERVIEW WORKSPACE
          </span>

          <h1>
            Welcome back, {currentUser?.name || "Candidate"}!
          </h1>

          <p>
            Build confidence, improve your skills and prepare
            for your next interview.
          </p>
        </div>

        <div className="welcome-decoration">IA</div>
      </section>

      <section className="dashboard-stats">
        <div className="stat-card">
          <div className="stat-icon purple">▣</div>
          <div>
            <p>Total Interviews</p>
            <h2>{loadingHistory ? "..." : totalInterviews}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">✓</div>
          <div>
            <p>Completed</p>
            <h2>{loadingHistory ? "..." : completedInterviews}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon purple">⌨</div>
          <div>
            <p>Classic Interviews</p>
            <h2>{loadingHistory ? "..." : classicInterviews.length}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">🎙</div>
          <div>
            <p>Voice Interviews</p>
            <h2>{loadingHistory ? "..." : voiceInterviews.length}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon orange">✦</div>
          <div>
            <p>Questions Practiced</p>
            <h2>{loadingHistory ? "..." : totalQuestions}</h2>
          </div>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-label">GET STARTED</span>
            <h2>Choose Your Interview Mode</h2>
            <p>Select how you want to practice today.</p>
          </div>
        </div>

        <div className="interview-modes">
          <article className="mode-card classic-mode">
            <div className="mode-icon">⌨</div>

            <span className="mode-tag">TEXT BASED PRACTICE</span>

            <h3>Classic Interview</h3>

            <p>
              Practice with AI-generated questions. Submit your
              answers and receive personalized AI feedback.
            </p>

            <ul>
              <li>Resume-based questions</li>
              <li>Technical, Coding and HR rounds</li>
              <li>AI-powered answer evaluation</li>
              <li>Interview history and reports</li>
            </ul>

            <button
              className="mode-button classic-button"
              onClick={onOpenClassic}
            >
              Start Classic Interview <span>→</span>
            </button>
          </article>

          <article className="mode-card voice-mode">
            <div className="mode-icon">🎙</div>

            <span className="mode-tag">CONVERSATIONAL PRACTICE</span>

            <h3>AI Voice Interview</h3>

            <p>
              Experience a conversational interview environment
              where you can interact using your voice.
            </p>

            <ul>
              <li>Voice-based interaction</li>
              <li>Real-time conversation experience</li>
              <li>Natural interview environment</li>
              <li>Personalized feedback</li>
            </ul>

            <button
              className="mode-button voice-button"
              onClick={onOpenVoice}
            >
              Explore Voice Interview <span>→</span>
            </button>
          </article>
        </div>
      </section>

      <section className="dashboard-section recent-section">
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-label">YOUR PROGRESS</span>
            <h2>Recent Activity</h2>
            <p>Your latest interview sessions.</p>
          </div>

          <button
            className="refresh-button"
            onClick={onRefresh}
            disabled={loadingHistory}
          >
            {loadingHistory ? "Loading..." : "↻ Refresh"}
          </button>
        </div>

        {loadingHistory ? (
          <div className="empty-activity">
            Loading your interview activity...
          </div>
        ) : recentInterviews.length === 0 ? (
          <div className="empty-activity">
            <div className="empty-icon">▣</div>
            <h3>No interviews yet</h3>
            <p>
              Start your first interview to see your activity here.
            </p>
          </div>
        ) : (
          <div className="recent-list">
            {recentInterviews.map((item) => (
              <div
                className="recent-item"
                key={item.interviewId}
              >
                <div className="recent-item-icon">▣</div>

                <div className="recent-item-info">
                  <h3>{item.role}</h3>
                  <p>
                    {(item.interviewType || "classic") === "voice" ? "Voice Interview" : "Classic Interview"}
                    {" · "}{item.experience} · {item.difficulty}
                    {item.interviewType === "voice" ? " · Voice session" : ` · ${item.totalQuestions || 0} Questions`}
                  </p>
                  <small>
                    {item.startedAt
                      ? new Date(item.startedAt).toLocaleDateString()
                      : "Date unavailable"}
                  </small>
                </div>

                <span
                  className={`recent-status ${item.status}`}
                >
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <footer className="dashboard-footer">
        InterviewArena AI · Practice. Improve. Succeed.
      </footer>
    </main>
  );
}

export default HomeDashboard;
