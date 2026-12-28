import { useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, AlertCircle, Bot } from "lucide-react";
import { Brand } from "./Sidebar";

const AUTH_URL = "http://localhost:5000/api/auth";

function Auth({ onLogin, onBack }) {
  const [isLogin, setIsLogin] = useState(true);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const endpoint = isLogin ? "/login" : "/signup";

      const body = isLogin
        ? { email: email.trim(), password }
        : {
            name: name.trim(),
            email: email.trim(),
            password
          };

      const response = await fetch(`${AUTH_URL}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed.");
      }

      if (isLogin) {
        onLogin(data.token, data.user);
      } else {
        setMessage("Account created successfully! Please sign in.");

        setIsLogin(true);
        setName("");
        setPassword("");
        setShowPassword(false);
      }
    } catch (err) {
      setError(err.message || "Unable to connect to backend.");
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setIsLogin(!isLogin);

    setName("");
    setPassword("");
    setShowPassword(false);

    setError("");
    setMessage("");
  };

  const passwordLength = password.length;
  const passwordTooShort = !isLogin && passwordLength > 0 && passwordLength < 8;
  const passwordValid = passwordLength >= 8;

  return (
    <main className="auth-page">
      <section className="auth-visual" aria-hidden="false">
        <Brand />

        <div className="auth-visual-main">
          <span className="eyebrow">AI-powered interview platform</span>
          <h1>
            Prepare smarter.
            <br />
            <span className="gradient-text">Perform better.</span>
          </h1>
          <p>
            Practice real-world interviews, sharpen your communication and build confidence with
            your personal AI interview partner.
          </p>

          <ul className="auth-points">
            <li><CheckCircle2 size={18} /> AI-powered interview questions</li>
            <li><CheckCircle2 size={18} /> Personalized performance feedback</li>
            <li><CheckCircle2 size={18} /> Track your progress over time</li>
          </ul>
        </div>

        <div className="auth-visual-footer">
          <Bot size={16} /> Practice. Improve. Succeed.
        </div>
      </section>

      <section className="auth-form-section">
        <div className="auth-form-container fade-up">
          <div className="auth-mobile-brand">
            <Brand />
          </div>

          {onBack && (
            <button type="button" className="btn btn-ghost auth-back" onClick={onBack}>
              <ArrowLeft size={16} /> Back to home
            </button>
          )}

          <div className="auth-heading">
            <span className="eyebrow">{isLogin ? "Welcome back" : "Get started"}</span>
            <h2>{isLogin ? "Sign in to your account" : "Create your account"}</h2>
            <p>
              {isLogin
                ? "Enter your details to continue your interview preparation."
                : "Join InterviewArena AI and start preparing for your interviews."}
            </p>
          </div>

          {message && (
            <div className="alert alert-success" role="status">
              <CheckCircle2 size={18} className="alert-icon" />
              <span>{message}</span>
            </div>
          )}

          {error && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={18} className="alert-icon" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            {!isLogin && (
              <div className="field">
                <label className="field-label" htmlFor="auth-name">Full name</label>
                <input
                  id="auth-name"
                  className="field-input"
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  required
                />
              </div>
            )}

            <div className="field">
              <label className="field-label" htmlFor="auth-email">Email address</label>
              <input
                id="auth-email"
                className="field-input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="auth-password">Password</label>
              <div className="password-wrapper">
                <input
                  id="auth-password"
                  className="field-input"
                  type={showPassword ? "text" : "password"}
                  placeholder={isLogin ? "Enter your password" : "At least 8 characters"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  minLength={isLogin ? undefined : 8}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {!isLogin && (
                <div className="password-rules" aria-live="polite">
                  <span className={passwordValid ? "rule-met" : passwordTooShort ? "rule-unmet" : ""}>
                    {passwordValid ? <CheckCircle2 size={14} /> : null}
                    {passwordValid
                      ? "Minimum length met"
                      : `Use at least 8 characters${passwordLength ? ` (${8 - passwordLength} more)` : ""}`}
                  </span>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg btn-block auth-submit"
              disabled={loading || (!isLogin && passwordTooShort)}
            >
              {loading ? (
                <>
                  <span className="spinner" aria-hidden="true" /> Please wait…
                </>
              ) : isLogin ? (
                <>Sign in <ArrowRight size={18} /></>
              ) : (
                <>Create account <ArrowRight size={18} /></>
              )}
            </button>
          </form>

          <div className="auth-switch">
            <span>{isLogin ? "Don't have an account?" : "Already have an account?"}</span>
            <button type="button" onClick={switchMode} disabled={loading}>
              {isLogin ? "Create an account" : "Sign in"}
            </button>
          </div>

          <p className="auth-terms">
            By continuing, you agree to use InterviewArena AI responsibly for interview preparation.
          </p>
        </div>
      </section>
    </main>
  );
}

export default Auth;
