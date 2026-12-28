import {
  ArrowRight,
  Bot,
  BarChart3,
  FileText,
  Mic,
  Upload,
  Target,
  MessageSquare,
  ClipboardCheck,
  History,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { Brand } from "./Sidebar";

const FEATURES = [
  {
    icon: FileText,
    title: "Resume-based questions",
    text: "Upload your resume and receive questions drawn from the projects and skills you actually list.",
  },
  {
    icon: Mic,
    title: "Live voice interviews",
    text: "Talk with an AI interviewer in real time. It listens, follows up and adapts to what you say.",
  },
  {
    icon: ClipboardCheck,
    title: "Structured AI evaluation",
    text: "Every answer is scored and reviewed so you know what worked and what to tighten up.",
  },
  {
    icon: History,
    title: "Interview history",
    text: "Revisit past sessions, compare attempts and track how your answers improve over time.",
  },
];

const STEPS = [
  { icon: Upload, title: "Upload your resume", text: "Add a PDF or DOCX. The engine reads your experience and skills." },
  { icon: Target, title: "Choose your target", text: "Pick a role, experience level and difficulty that match the job you want." },
  { icon: MessageSquare, title: "Answer or speak", text: "Type your answers in classic mode, or have a voice conversation." },
  { icon: BarChart3, title: "Review your report", text: "Read the evaluation, study the transcript and plan your next practice." },
];

const BENEFITS = [
  "Practice at your own pace, any time of day",
  "Get feedback on technical depth and communication",
  "Rehearse the spoken answers interviewers actually hear",
  "Keep every session in one place for reference",
];

function Landing({ onGetStarted }) {
  return (
    <div className="landing">
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <Brand />

          <nav className="landing-links" aria-label="Page sections">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#benefits">Benefits</a>
          </nav>

          <button type="button" className="btn btn-secondary" onClick={onGetStarted}>
            Sign in
          </button>
          <button type="button" className="btn btn-primary" onClick={onGetStarted}>
            Get started
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy fade-up">
          <span className="eyebrow">AI-powered interview preparation</span>
          <h1>
            Practice interviews that feel <span className="gradient-text">real.</span>
          </h1>
          <p className="hero-lead">
            Prepare with AI-generated questions built from your resume, answer by typing or speaking,
            and get a clear evaluation after every session.
          </p>

          <div className="hero-actions">
            <button type="button" className="btn btn-primary btn-lg" onClick={onGetStarted}>
              Start practicing <ArrowRight size={18} />
            </button>
            <a className="btn btn-secondary btn-lg" href="#how-it-works">
              See how it works
            </a>
          </div>

          <ul className="hero-points">
            <li><CheckCircle2 size={16} /> Resume-aware questions</li>
            <li><CheckCircle2 size={16} /> Voice or text practice</li>
            <li><CheckCircle2 size={16} /> Detailed reports</li>
          </ul>
        </div>

        <div className="hero-visual fade-up" aria-hidden="true">
          <div className="mock-window">
            <div className="mock-bar">
              <span /><span /><span />
              <em>Live interview · Python Developer</em>
            </div>

            <div className="mock-body">
              <div className="mock-bubble ai">
                <span className="mock-avatar"><Bot size={16} /></span>
                <p>Walk me through how you would structure a REST API for a task manager.</p>
              </div>

              <div className="mock-bubble user">
                <p>I would start with resources like tasks and projects, use nouns in the URL, and version the API.</p>
              </div>

              <div className="mock-wave">
                {Array.from({ length: 22 }, (_, i) => (
                  <span key={i} style={{ animationDelay: `${(i % 7) * 0.12}s` }} />
                ))}
              </div>

              <div className="mock-score">
                <Sparkles size={15} />
                <span>Sample feedback: strong structure, add pagination and auth details.</span>
              </div>
            </div>
          </div>
          <div className="glow glow-a" />
          <div className="glow glow-b" />
        </div>
      </section>

      <section className="landing-section" id="features">
        <div className="landing-head">
          <span className="eyebrow">Features</span>
          <h2>Everything you need to rehearse</h2>
          <p>Two interview modes, one workspace, and feedback you can act on.</p>
        </div>

        <div className="feature-grid">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <article className="card feature-card" key={feature.title}>
                <span className="feature-icon"><Icon size={20} /></span>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="landing-section" id="how-it-works">
        <div className="landing-head">
          <span className="eyebrow">How it works</span>
          <h2>From resume to report in four steps</h2>
        </div>

        <ol className="steps-grid">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <li className="card step-card" key={step.title}>
                <div className="step-top">
                  <span className="step-number">0{index + 1}</span>
                  <span className="feature-icon small"><Icon size={18} /></span>
                </div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="landing-section split-section" id="benefits">
        <div className="benefits-copy">
          <span className="eyebrow">Benefits</span>
          <h2>Build confidence before the real call</h2>
          <p>
            Interviews reward clear thinking and calm delivery. InterviewArena AI lets you practice both
            until they feel natural.
          </p>
          <ul className="benefit-list">
            {BENEFITS.map((benefit) => (
              <li key={benefit}><CheckCircle2 size={18} /> {benefit}</li>
            ))}
          </ul>
        </div>

        <div className="card benefit-panel">
          <ShieldCheck size={26} />
          <h3>Your practice stays yours</h3>
          <p>
            Sessions are saved to your account so you can review them later. Sign in to continue
            where you left off.
          </p>
          <button type="button" className="btn btn-secondary btn-block" onClick={onGetStarted}>
            Create your account
          </button>
        </div>
      </section>

      <section className="final-cta">
        <div className="final-cta-inner">
          <h2>Ready for your next interview?</h2>
          <p>Start a session in minutes. Upload a resume and begin.</p>
          <button type="button" className="btn btn-primary btn-lg" onClick={onGetStarted}>
            Get started free <ArrowRight size={18} />
          </button>
        </div>
      </section>

      <footer className="landing-footer">
        <Brand compact />
        <p>InterviewArena AI · Practice. Improve. Succeed.</p>
      </footer>
    </div>
  );
}

export default Landing;
