import { useState, useEffect, useRef } from "react";
import { AlertCircle, Menu, X } from "lucide-react";
import "./App.css";
import "./Dashboard.css";
import Auth from "./components/Auth";
import Landing from "./components/Landing";
import Sidebar, { Brand } from "./components/Sidebar";
import HomeDashboard from "./components/HomeDashboard";
import VoiceInterview from "./components/VoiceInterview";
import ClassicInterview from "./components/ClassicInterview";
import ReportPanel from "./components/ReportPanel";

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

    const voiceResponse = await fetch(
      "http://localhost:5000/api/voice-interviews",
      { headers: { Authorization: `Bearer ${authToken}` } }
    );
    const voiceData = await voiceResponse.json();
    if (!voiceResponse.ok) {
      throw new Error(voiceData.message || "Unable to fetch voice interview history.");
    }

    const combinedHistory = [
      ...(data.interviews || []),
      ...(voiceData.interviews || [])
    ].sort((a, b) => new Date(b.createdAt || b.startedAt) - new Date(a.createdAt || a.startedAt));
    setInterviews(combinedHistory);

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
    const selectedSummary = interviews.find(
      item => String(item.interviewId) === String(interviewId)
    );
    const isVoiceInterview = selectedSummary?.interviewType === "voice";
    const detailsBase = isVoiceInterview
      ? "http://localhost:5000/api/voice-interviews"
      : "http://localhost:5000/api/interviews";
    const response = await fetch(
      `${detailsBase}/${interviewId}`,
      {
        method: "GET",
        headers: { Authorization: `Bearer ${authToken}` }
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


  // UI-only state (layout and navigation). No API behaviour depends on these.
  const [showAuth, setShowAuth] = useState(false);
  const [navOpen, setNavOpen] = useState(false);

  const navigate = (view) => {
    setCurrentView(view);
    setNavOpen(false);
  };

  const classicState = {
    role, setRole,
    experience, setExperience,
    difficulty, setDifficulty,
    resumeFile,
    resumeAnalysis,
    resumeStatus,
    loadingResume,
    handleFileChange,
    handleResumeUpload,
    loadingQuestion,
    generateQuestion,
    question,
    answerType, setAnswerType,
    language, setLanguage,
    answer, setAnswer,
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
    classicInterviews,
    loadingHistory,
    fetchInterviewHistory,
    loadingDetails,
    fetchInterviewDetails,
  };

  if (authChecking) {
    return (
      <div className="boot-screen">
        <span className="spinner spinner-lg" aria-hidden="true" />
        <p>Verifying your session…</p>
      </div>
    );
  }

  if (!authToken || !currentUser) {
    return showAuth
      ? <Auth onLogin={handleLogin} onBack={() => setShowAuth(false)} />
      : <Landing onGetStarted={() => setShowAuth(true)} />;
  }

  return (
    <div className="app-shell">
      <Sidebar
        currentView={currentView}
        onNavigate={navigate}
        currentUser={currentUser}
        onLogout={handleLogout}
        isOpen={navOpen}
        onClose={() => setNavOpen(false)}
      />

      {navOpen && (
        <div className="nav-scrim" onClick={() => setNavOpen(false)} aria-hidden="true" />
      )}

      <div className="app-main">
        <header className="mobile-topbar">
          <Brand />
          <button
            type="button"
            className="icon-button"
            onClick={() => setNavOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={20} />
          </button>
        </header>

        <main className="app-content">
          {error && currentView !== "voice" && (
            <div className="alert alert-error app-alert" role="alert">
              <AlertCircle size={18} className="alert-icon" />
              <span>{error}</span>
              <button
                type="button"
                className="alert-dismiss"
                onClick={() => setError("")}
                aria-label="Dismiss"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {currentView === "home" && (
            <HomeDashboard
              currentUser={currentUser}
              interviews={interviews}
              loadingHistory={loadingHistory}
              onRefresh={fetchInterviewHistory}
              onOpenClassic={() => navigate("classic")}
              onOpenVoice={() => navigate("voice")}
            />
          )}

          {currentView === "voice" && (
            <VoiceInterview
              authToken={authToken}
              onBack={() => navigate("home")}
              onRefresh={fetchInterviewHistory}
              interviews={interviews}
              loadingHistory={loadingHistory}
              loadingDetails={loadingDetails}
              onOpenReport={fetchInterviewDetails}
            />
          )}

          {currentView === "classic" && (
            <ClassicInterview {...classicState} />
          )}

          <ReportPanel
            loading={loadingDetails}
            interview={selectedInterview}
            onClose={() => setSelectedInterview(null)}
          />
        </main>
      </div>
    </div>
  );
}

export default App;
