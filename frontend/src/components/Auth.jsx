
import { useState } from "react";

const AUTH_URL = "http://localhost:5000/api/auth";

function Auth({ onLogin }) {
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

  return (
    <main className="auth-page">

      <div className="auth-wrapper">

        {/* Left Branding Section */}

        <section className="auth-visual">

          <div className="auth-visual-content">

            <div className="auth-logo">
              <span className="auth-logo-icon">IA</span>

              <span>
                InterviewArena <strong>AI</strong>
              </span>
            </div>

            <div className="auth-visual-main">

              <span className="auth-badge">
                AI POWERED INTERVIEW PLATFORM
              </span>

              <h1>
                Prepare smarter.
                <br />
                <span>Perform better.</span>
              </h1>

              <p>
                Practice real-world interviews, improve your
                communication skills and build confidence
                with your personal AI interview partner.
              </p>

              <div className="auth-features">

                <div className="auth-feature">
                  <span className="feature-check">✓</span>
                  AI-powered interview questions
                </div>

                <div className="auth-feature">
                  <span className="feature-check">✓</span>
                  Personalized performance feedback
                </div>

                <div className="auth-feature">
                  <span className="feature-check">✓</span>
                  Track your interview progress
                </div>

              </div>

            </div>

            <div className="auth-visual-footer">
              Practice. Improve. Succeed.
            </div>

          </div>

          <div className="auth-decoration auth-decoration-one"></div>
          <div className="auth-decoration auth-decoration-two"></div>

        </section>


        {/* Right Authentication Section */}

        <section className="auth-form-section">

          <div className="auth-form-container">

            <div className="auth-mobile-logo">
              <span className="auth-logo-icon">IA</span>

              <span>
                InterviewArena <strong>AI</strong>
              </span>
            </div>

            <div className="auth-heading">

              <span className="auth-heading-label">
                {isLogin ? "WELCOME BACK" : "GET STARTED"}
              </span>

              <h2>
                {isLogin ? "Sign in to your account" : "Create your account"}
              </h2>

              <p>
                {isLogin
                  ? "Enter your details to continue your interview preparation."
                  : "Join InterviewArena AI and start preparing for your interviews."}
              </p>

            </div>


            {/* Success Message */}

            {message && (
              <div className="auth-message auth-success">
                <span>✓</span>
                {message}
              </div>
            )}


            {/* Error Message */}

            {error && (
              <div className="auth-message auth-error">
                <span>!</span>
                {error}
              </div>
            )}


            <form onSubmit={handleSubmit} className="auth-form">

              {!isLogin && (
                <div className="auth-field">

                  <label htmlFor="auth-name">
                    Full Name
                  </label>

                  <input
                    id="auth-name"
                    type="text"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    required
                  />

                </div>
              )}


              <div className="auth-field">

                <label htmlFor="auth-email">
                  Email Address
                </label>

                <input
                  id="auth-email"
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />

              </div>


              <div className="auth-field">

                <label htmlFor="auth-password">
                  Password
                </label>

                <div className="auth-password-wrapper">

                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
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
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>

                </div>

                {!isLogin && (
                  <span className="auth-field-hint">
                    Password must contain at least 8 characters.
                  </span>
                )}

              </div>


              <button
                type="submit"
                className="auth-submit-button"
                disabled={loading}
              >
                {loading
                  ? "Please wait..."
                  : isLogin
                  ? "Sign In"
                  : "Create Account"}

                {!loading && <span>→</span>}
              </button>

            </form>


            <div className="auth-divider">
              <span></span>
              <p>OR</p>
              <span></span>
            </div>


            <div className="auth-switch">

              <span>
                {isLogin
                  ? "Don't have an account?"
                  : "Already have an account?"}
              </span>

              <button
                type="button"
                onClick={switchMode}
                disabled={loading}
              >
                {isLogin ? "Create an account" : "Sign in"}
              </button>

            </div>


            <p className="auth-terms">
              By continuing, you agree to use InterviewArena AI
              responsibly for interview preparation.
            </p>

          </div>

        </section>

      </div>

    </main>
  );
}

export default Auth;
