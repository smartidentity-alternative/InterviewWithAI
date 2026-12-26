import { useState, useEffect, useRef } from "react";
import "./App.css";
import Auth from "./components/Auth";
import HomeDashboard from "./components/HomeDashboard";
import VoiceInterview from "./components/VoiceInterview";

const API_URL = "http://localhost:5000/api/interview";

function App() {

  const [authToken, setAuthToken] = useState(
    sessionStorage.getItem("token") || ""
  );

  const [currentUser, setCurrentUser] = useState(() => {
    const savedUser = sessionStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [authChecking, setAuthChecking] = useState(true);
  const [currentView, setCurrentView] = useState("home");

  const handleLogin = (token, user) => {
    sessionStorage.setItem("token", token);
    sessionStorage.setItem("user", JSON.stringify(user));

    setAuthToken(token);
    setCurrentUser(user);
  };
  const handleLogout = () => {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("user");

  setAuthToken("");
  setCurrentUser(null);
  setCurrentView("home");
  };

  const [role, setRole] = useState("Python Developer");
  const [experience, setExperience] = useState("Fresher");
  const [difficulty, setDifficulty] = useState("Easy");

  const [resumeFile, setResumeFile] = useState(null);
  const [resumeAnalysis, setResumeAnalysis] = useState(null);
  const [resumeStatus, setResumeStatus] = useState("");

  const [answerType, setAnswerType] = useState("technical");
  const [language, setLanguage] = useState("Python");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [evaluation, setEvaluation] = useState("");

  const [interviewId, setInterviewId] = useState(null);
  const [interviews, setInterviews] = useState([]);
  const classicInterviews = interviews.filter(
    (item) => (item.interviewType || "classic") === "classic"
  );
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [selectedInterview, setSelectedInterview] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [loadingResume, setLoadingResume] = useState(false);
  const [loadingQuestion, setLoadingQuestion] = useState(false);
  const [loadingEvaluation, setLoadingEvaluation] = useState(false);
  const [error, setError] = useState("");
  // Voice Support
  const [voiceSupport, setVoiceSupport] = useState({
    speechRecognition: false,
    speechSynthesis: false
  });
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  // Resume Upload and Analysis
  const handleResumeUpload = async () => {
  if (!resumeFile) {
    setError("Please select your resume first.");
    return;
  }

  setLoadingResume(true);
  setError("");
  setResumeAnalysis(null);
  setResumeStatus("");

  try {
    const formData = new FormData();
    formData.append("file", resumeFile);

    const response = await fetch(`${API_URL}/resume`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${authToken}`
      },
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Resume analysis failed.");
    }

    if (
      data.status !== "success" ||
      !data.resume_analysis ||
      data.resume_analysis.error
    ) {
      throw new Error(
        data.resume_analysis?.error?.message ||
        "Unable to analyze resume."
      );
    }

    setResumeAnalysis(data.resume_analysis);
    setResumeStatus("Resume analyzed successfully!");

  } catch (err) {
    setError(err.message || "Unable to upload resume.");
  } finally {
    setLoadingResume(false);
  }
};

// Speak AI Interview Question
const speakQuestion = (text) => {
  if (!("speechSynthesis" in window)) {
    setError("Text-to-Speech is not supported in this browser.");
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);

  utterance.lang = "en-IN";
  utterance.rate = 0.95;
  utterance.pitch = 1;
  utterance.volume = 1;

  window.speechSynthesis.speak(utterance);
};

// Start Speech Recognition
const startListening = () => {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    setError("Speech Recognition is not supported.");
    return;
  }

  if (isListening) return;

  const recognition = new SpeechRecognition();

  recognition.lang = "en-IN";
  recognition.continuous = true;
  recognition.interimResults = true;

  recognition.onstart = () => {
    setIsListening(true);
    setError("");
  };

  recognition.onresult = (event) => {
    let transcript = "";

    for (let i = 0; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript + " ";
    }

    setAnswer(transcript.trim());
  };

  recognition.onerror = (event) => {
    setIsListening(false);

    if (event.error !== "no-speech" && event.error !== "aborted") {
      setError(`Microphone error: ${event.error}`);
    }
  };

  recognition.onend = () => {
    setIsListening(false);
  };

  recognitionRef.current = recognition;

  try {
    recognition.start();
  } catch (err) {
    setIsListening(false);
    setError("Unable to start microphone. Please try again.");
  }
};

// Stop Speech Recognition
const stopListening = () => {
  if (recognitionRef.current) {
    recognitionRef.current.stop();
  }
};

// Generate Interview Question
const generateQuestion = async () => {
  if (!resumeAnalysis) {
    setError("Please upload and analyze your resume first.");
    return;
  }

  setLoadingQuestion(true);
  setError("");
  setEvaluation("");
  setAnswer("");

  try {
    // Step 1: Generate question from AI Engine
    const response = await fetch(`${API_URL}/question`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`
      },
      body: JSON.stringify({
        role,
        experience,
        difficulty,
        topic: "Resume-based technical interview",
        resume_analysis: resumeAnalysis,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.detail || data.message || "Question generation failed."
      );
    }

    if (data.status !== "success" || !data.question) {
      throw new Error(data.question || "Unable to generate question.");
    }

    // Step 2: Create interview session only once
    if (!interviewId) {
      const sessionResponse = await fetch(
        "http://localhost:5000/api/interviews",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`
          },
          body: JSON.stringify({
            role,
            experience,
            difficulty,
            interviewType: "classic"
          })
        }
      );

      const sessionData = await sessionResponse.json();

      if (!sessionResponse.ok) {
        throw new Error(
          sessionData.message || "Unable to create interview session."
        );
      }

      setInterviewId(sessionData.interviewId);
    }

    // Step 3: Display and speak generated question
    setQuestion(data.question);
    speakQuestion(data.question);

  } catch (err) {
    setError(err.message || "Unable to connect to backend.");
  } finally {
    setLoadingQuestion(false);
  }
};

//evaulate answer


const evaluateAnswer = async () => {
  if (!answer.trim()) {
    setError("Please enter your answer first.");
    return;
  }

  if (!interviewId) {
    setError("Interview session not found. Generate a question first.");
    return;
  }

  setLoadingEvaluation(true);
  setError("");
  setEvaluation("");

  try {
    // Step 1: Evaluate answer using AI Engine
    const response = await fetch(`${API_URL}/evaluate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`
      },
      body: JSON.stringify({
        answer_type: answerType,
        question,
        answer,
        role,
        language,
        execution_results: "Not executed",
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Evaluation failed.");
    }

    // Step 2: Save question, answer and evaluation in MongoDB
    const saveResponse = await fetch(
      `http://localhost:5000/api/interviews/${interviewId}/questions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          question,
          answer,
          answerType,
          language,
          evaluation: data.evaluation
        })
      }
    );

    const saveData = await saveResponse.json();

    if (!saveResponse.ok) {
      throw new Error(
        saveData.message || "Evaluation generated, but saving failed."
      );
    }

    // Step 3: Display evaluation after successful saving
    setEvaluation(data.evaluation);

  } catch (err) {
    setError(err.message || "Unable to connect to backend.");
  } finally {
    setLoadingEvaluation(false);
  }
};



const finishInterview = async () => {
  if (!interviewId) {
    setError("No active interview session found.");
    return;
  }

  try {
    setError("");

    const response = await fetch(
      `http://localhost:5000/api/interviews/${interviewId}/complete`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to finish interview.");
    }

    setInterviewId(null);
    setQuestion("");
    setAnswer("");
    setEvaluation("");

    // Refresh interview history
    await fetchInterviewHistory();

alert("Interview completed successfully!");
  } catch (err) {
    setError(err.message || "Unable to finish interview.");
  }
};


const fetchInterviewHistory = async () => {
  setLoadingHistory(true);

  try {
    const response = await fetch(
      "http://localhost:5000/api/interviews",
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Unable to fetch interview history."
      );
    }

    setInterviews(data.interviews || []);

  } catch (err) {
    setError(err.message || "Unable to fetch interview history.");
  } finally {
    setLoadingHistory(false);
  }
};


const fetchInterviewDetails = async (interviewId) => {
  setLoadingDetails(true);
  setSelectedInterview(null);
  setError("");

  try {
    const response = await fetch(
      `http://localhost:5000/api/interviews/${interviewId}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Unable to fetch interview details."
      );
    }

    setSelectedInterview(data.interview);

  } catch (err) {
    setError(err.message || "Unable to fetch interview details.");
  } finally {
    setLoadingDetails(false);
  }
};




  // Select Resume
  const handleFileChange = (e) => {
    const file = e.target.files[0];

    setResumeFile(null);
    setResumeAnalysis(null);
    setResumeStatus("");
    setError("");

    if (!file) return;

    const allowedExtensions = [".pdf", ".docx"];
    const extension = file.name
      .toLowerCase()
      .slice(file.name.lastIndexOf("."));

    if (!allowedExtensions.includes(extension)) {
      setError("Only PDF and DOCX files are supported.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Resume size must be less than 5 MB.");
      e.target.value = "";
      return;
    }

    setResumeFile(file);
  };

  // Reset Interview Question
  const nextQuestion = () => {
    setQuestion("");
    setAnswer("");
    setEvaluation("");
    setError("");
  };


  useEffect(() => {
  const verifySession = async () => {
    if (!authToken) {
      setAuthChecking(false);
      return;
    }

    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/profile",
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error("Session expired");
      }

      setCurrentUser(data.user);
      sessionStorage.setItem("user", JSON.stringify(data.user));

    } catch (error) {
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");
      setAuthToken("");
      setCurrentUser(null);

    } finally {
      setAuthChecking(false);
    }
  };
  verifySession();
}, [authToken]);

useEffect(() => {
  if (authToken && !authChecking) {
    fetchInterviewHistory();
  }
}, [authToken, authChecking]);

// Check Browser Voice Support
useEffect(() => {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  setVoiceSupport({
    speechRecognition: !!SpeechRecognition,
    speechSynthesis: "speechSynthesis" in window
  });
  console.log("Voice Support:", {
  speechRecognition: !!SpeechRecognition,
  speechSynthesis: "speechSynthesis" in window
});
}, []);


  if (authChecking) {
    return <p>Verifying session...</p>;
  }

  if (!authToken || !currentUser) {
    return <Auth onLogin={handleLogin} />;
  }

  {currentView !== "home" && (
  <button
    className="secondary-button"
    onClick={() => setCurrentView("home")}
  >
    Dashboard
  </button>
  )}


  return (
    <div className="app">
      <header className="navbar">
        <div className="brand">
          <div className="brand-icon">IA</div>
          <span>InterviewArena <strong>AI</strong></span>
        </div>

        <div className="nav-actions">
          <span className="nav-status">
            <span className="status-dot"></span>
            AI Engine
          </span>

          <span className="user-name">
            {currentUser?.name}
          </span>

          <button onClick={handleLogout} className="logout-button">
            Logout
          </button>
        </div>
      </header>

                {currentView === "home" && (
            <HomeDashboard
              currentUser={currentUser}
              interviews={interviews}
              loadingHistory={loadingHistory}
              onRefresh={fetchInterviewHistory}
              onOpenClassic={() => setCurrentView("classic")}
              onOpenVoice={() => setCurrentView("voice")}
            />
          )}

              {currentView === "voice" && (
                <VoiceInterview
                  authToken={authToken}
                  onBack={() => setCurrentView("home")}
                  onRefresh={fetchInterviewHistory}
                />
              )}

          {currentView === "classic" && (
            <main className="container">
          <section className="hero-section">
          <span className="eyebrow">AI POWERED INTERVIEW PLATFORM</span>
          
          <h1>
            Practice smarter.<br />
            <span>Interview better.</span>
          </h1>

          <p>
            Prepare for real-world interviews with AI-generated questions
            and personalized feedback.
          </p>
        </section>

        <section className="history-section">
          <div className="section-heading">
            <div>
              <span className="step-label">YOUR ACTIVITY</span>
              <h2>Interview History</h2>
              <p>Track your previous interview sessions.</p>
            </div>

            <button
              className="secondary-button"
              onClick={fetchInterviewHistory}
              disabled={loadingHistory}
            >
              {loadingHistory ? "Loading..." : "Refresh"}
            </button>
          </div>

          {loadingHistory ? (
            <p>Loading interview history...</p>
          ) : classicInterviews.length === 0 ? (
            <p>No previous interviews found. Start your first interview!</p>
          ) : (
            <div className="history-list">
              {classicInterviews.map((interview) => (
                <div
                  className="history-card"
                  key={interview.interviewId}
                >
                  <h3>{interview.role}</h3>
              
                  <p>
                    Experience: {interview.experience}
                  </p>
              
                  <p>
                    Difficulty: {interview.difficulty}
                  </p>
              
                  <p>
                    Total Questions: {interview.totalQuestions}
                  </p>
              
                  <p>
                    Date: {new Date(interview.startedAt).toLocaleDateString()}
                  </p>
              
                  <span className={`history-status ${interview.status}`}>
                    {interview.status}
                  </span>
                  <button
                    className="secondary-button"
                    onClick={() => fetchInterviewDetails(interview.interviewId)}
                    disabled={loadingDetails}
                  >
                    View Details →
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>


        {loadingDetails && (
          <section className="evaluation-card">
            <p>Loading interview details...</p>
          </section>
        )}
        
        {selectedInterview && (
          <section className="interview-card">
            <div className="section-heading">
              <div>
                <span className="step-label">INTERVIEW REPORT</span>
                <h2>{selectedInterview.role}</h2>
                <p>
                  {selectedInterview.experience} · {selectedInterview.difficulty}
                </p>
              </div>
        
              <button
                className="secondary-button"
                onClick={() => setSelectedInterview(null)}
              >
                Close
              </button>
            </div>
        
            <p>
              **Status:** {selectedInterview.status}
            </p>
        
            <p>
              **Total Questions:** {selectedInterview.questions?.length || 0}
            </p>
        
            {selectedInterview.questions?.map((item, index) => (
              <div className="question-box" key={index}>
                <span>QUESTION {index + 1}</span>
            
                <h3>{item.question}</h3>
            
                <p><strong>Your Answer:</strong></p>
                <p>{item.answer || "No answer submitted."}</p>
            
                <p><strong>AI Evaluation:</strong></p>
                <pre className="evaluation-content">
                  {typeof item.evaluation === "string"
                    ? item.evaluation
                    : JSON.stringify(item.evaluation, null, 2)}
                </pre>
              </div>
            ))}
          </section>
        )}



        <section className="setup-card">
          <div className="section-heading">
            <div>
              <span className="step-label">STEP 01</span>
              <h2>Configure your interview</h2>
              <p>Choose your interview preferences to get started.</p>
            </div>

            <div className="heading-icon">⚙</div>
          </div>

          <div className="form-grid">
            <label>
              Job Role
              <input
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Python Developer"
              />
            </label>

            <label>
              Experience
              <select
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
              >
                <option>Fresher</option>
                <option>0-1 Years</option>
                <option>1-3 Years</option>
                <option>3-5 Years</option>
                <option>5+ Years</option>
              </select>
            </label>

            <label>
              Difficulty
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
              >
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </select>
            </label>
          </div>

          <div className="resume-upload">
            <label>
              Upload Your Resume (PDF / DOCX)
              <input
                type="file"
                accept=".pdf,.docx"
                onChange={handleFileChange}
              />
            </label>

            {resumeFile && (
              <p className="resume-file-name">
                Selected: {resumeFile.name}
              </p>
            )}

            <button
              className="secondary-button"
              onClick={handleResumeUpload}
              disabled={!resumeFile || loadingResume}
            >
              {loadingResume ? "Analyzing Resume..." : "Upload & Analyze Resume"}
            </button>

            {resumeStatus && (
              <p className="resume-success">{resumeStatus}</p>
            )}
          </div>

          <button
            className="primary-button"
            onClick={generateQuestion}
            disabled={
              loadingQuestion ||
              loadingResume ||
              !role.trim() ||
              !resumeAnalysis
            }
          >
            {loadingQuestion
              ? "Generating question..."
              : "Generate Interview Question"}

            {!loadingQuestion && <span>→</span>}
          </button>
        </section>

        {error && <div className="error-message">{error}</div>}

        {question && (
          <section className="interview-card">
            <div className="section-heading">
              <div>
                <span className="step-label">STEP 02</span>
                <h2>Your interview question</h2>
                <p>Read carefully and write your answer below.</p>
              </div>

              <span className="question-tag">{difficulty}</span>
            </div>

            <div className="question-box">
              <span>AI INTERVIEWER</span>
              <h3>{question}</h3>
            </div>

            <div className="answer-heading">
              <div>
                <span className="step-label">STEP 03</span>
                <h2>Submit your answer</h2>
              </div>
            </div>

            <div className="form-grid answer-options">
              <label>
                Answer Category
                <select
                  value={answerType}
                  onChange={(e) => setAnswerType(e.target.value)}
                >
                  <option value="technical">Technical</option>
                  <option value="coding">Coding</option>
                  <option value="hr">HR / Behavioral</option>
                </select>
              </label>

              {answerType === "coding" && (
                <label>
                  Programming Language
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                  >
                    <option>Python</option>
                    <option>Java</option>
                    <option>JavaScript</option>
                    <option>C++</option>
                  </select>
                </label>
              )}
            </div>
            <div className="voice-controls">
              <button
                type="button"
                className="secondary-button"
                onClick={startListening}
                disabled={!voiceSupport.speechRecognition || isListening}
              >
                🎤 {isListening ? "Listening..." : "Start Speaking"}
              </button>
                        
              <button
                type="button"
                className="secondary-button"
                onClick={stopListening}
                disabled={!isListening}
              >
                Stop Recording
              </button>
            </div>
            <label className="answer-label">
              Your Answer
              <textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Type your answer here..."
                rows={7}
              />
            </label>

            
            <div className="action-row">
              <button
                className="primary-button"
                onClick={evaluateAnswer}
                disabled={loadingEvaluation || !answer.trim() || !!evaluation}
              >
                {loadingEvaluation
                  ? "Evaluating..."
                  : "Evaluate My Answer"}

                {!loadingEvaluation && <span>→</span>}
              </button>
                
              <button className="secondary-button" onClick={nextQuestion}>
                New Question
              </button>
                
              <button
                className="secondary-button"
                onClick={finishInterview}
                disabled={!interviewId || loadingEvaluation || loadingQuestion}
              >
                Finish Interview
              </button>
            </div>

          </section>
        )}

        {evaluation && (
          <section className="evaluation-card">
            <div className="section-heading">
              <div>
                <span className="step-label">STEP 04</span>
                <h2>Your AI evaluation</h2>
                <p>Review your performance and identify areas to improve.</p>
              </div>

              <div className="result-icon">✓</div>
            </div>

            <pre className="evaluation-content">{evaluation}</pre>

            <button className="secondary-button" onClick={nextQuestion}>
              Practice Another Question
            </button>
          </section>
        )}

        <footer>
          <p>InterviewArena AI · Practice. Improve. Succeed.</p>
        </footer>
      </main>
      )}
    </div>
  );
}

export default App;
