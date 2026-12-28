
import { useState, useEffect, useRef } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  FileUp,
  Mic,
  MicOff,
  RefreshCw,
  X,
} from "lucide-react";
import "../Dashboard.css";
import { ActivityChart, EvaluationView } from "./ui";
import { formatDate, formatTime } from "../utils/format";

const API_URL = "http://localhost:5000/api/interview";
const VOICE_API_URL = "http://localhost:5000/api/voice-interviews";
const VOICE_URL = "ws://localhost:5000/api/voice-interview";

function VoiceInterview({
  onBack,
  authToken,
  onRefresh,
  interviews = [],
  loadingHistory = false,
  loadingDetails = false,
  onOpenReport,
}) {
  const [role, setRole] = useState("Python Developer");
  const [experience, setExperience] = useState("Fresher");
  const [difficulty, setDifficulty] = useState("Easy");

  const [resumeFile, setResumeFile] = useState(null);
  const [resumeAnalysis, setResumeAnalysis] = useState(null);

  const [interviewId, setInterviewId] = useState(null);
  const [transcript, setTranscript] = useState([]);
  const [evaluation, setEvaluation] = useState(null);
  const [loadingResume, setLoadingResume] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [connected, setConnected] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const socketRef = useRef(null);
  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const processorRef = useRef(null);
  const sourceRef = useRef(null);
  const playbackSourcesRef = useRef([]);
  const nextPlayTimeRef = useRef(0);
  const transcriptRef = useRef([]);

  const headers = {
    Authorization: `Bearer ${authToken}`
  };

  useEffect(() => {
    return () => {
      cleanupVoice();
    };
  }, []);

const addTranscript = (speaker, text) => {
  if (!text || !text.trim()) return;

  const cleanText = text.trim();

  // Update ref immediately
  const updated = [...transcriptRef.current];
  const lastIndex = updated.length - 1;

  if (
    lastIndex >= 0 &&
    updated[lastIndex].speaker === speaker
  ) {
    updated[lastIndex] = {
      ...updated[lastIndex],
      text: updated[lastIndex].text + " " + cleanText
    };
  } else {
    updated.push({
      speaker,
      text: cleanText,
      createdAt: new Date().toISOString()
    });
  }

  transcriptRef.current = updated;
  setTranscript(updated);
};

  const cleanupVoice = () => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }

    sourceRef.current?.disconnect();
    sourceRef.current = null;

    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;

    playbackSourcesRef.current.forEach(source => {
      try {
        source.stop();
      } catch {}
    });

    playbackSourcesRef.current = [];
    nextPlayTimeRef.current = 0;

    if (socketRef.current) {
      const socket = socketRef.current;
      socketRef.current = null;

      if (socket.readyState === WebSocket.OPEN ||
          socket.readyState === WebSocket.CONNECTING) {
        socket.close();
      }
    }

    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }

    setConnected(false);
    setListening(false);
    setSpeaking(false);
  };

  const analyzeResume = async () => {
    if (!resumeFile) {
      setError("Please select your resume first.");
      return;
    }

    setLoadingResume(true);
    setError("");
    setMessage("");

    try {
      const formData = new FormData();
      formData.append("file", resumeFile);

      const response = await fetch(`${API_URL}/resume`, {
        method: "POST",
        headers,
        body: formData
      });

      const data = await response.json();

      if (!response.ok || data.status !== "success" ||
          !data.resume_analysis || data.resume_analysis.error) {
        throw new Error(data.message || "Resume analysis failed.");
      }

      setResumeAnalysis(data.resume_analysis);
      setMessage("Resume analyzed successfully.");

    } catch (err) {
      setError(err.message || "Resume analysis failed.");
    } finally {
      setLoadingResume(false);
    }
  };

  // Convert browser audio to PCM 16-bit mono 16kHz
  const convertToPCM16 = (input, inputRate) => {
    const ratio = inputRate / 16000;
    const outputLength = Math.floor(input.length / ratio);
    const output = new Int16Array(outputLength);

    for (let i = 0; i < outputLength; i++) {
      const start = Math.floor(i * ratio);
      const end = Math.min(
        Math.floor((i + 1) * ratio),
        input.length
      );

      let sum = 0;
      for (let j = start; j < end; j++) {
        sum += input[j];
      }

      const sample = end > start ? sum / (end - start) : 0;
      const clamped = Math.max(-1, Math.min(1, sample));

      output[i] = clamped < 0
        ? clamped * 32768
        : clamped * 32767;
    }

    return output;
  };

  const playAudio = async (base64) => {
    const context = audioContextRef.current;
    if (!context) return;

    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const pcm = new Int16Array(
      bytes.buffer,
      bytes.byteOffset,
      Math.floor(bytes.byteLength / 2)
    );

    const audioBuffer = context.createBuffer(
      1,
      pcm.length,
      24000
    );

    const channel = audioBuffer.getChannelData(0);

    for (let i = 0; i < pcm.length; i++) {
      channel[i] = pcm[i] / 32768;
    }

    const source = context.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(context.destination);

    const startAt = Math.max(
      context.currentTime + 0.02,
      nextPlayTimeRef.current
    );

    nextPlayTimeRef.current = startAt + audioBuffer.duration;

    playbackSourcesRef.current.push(source);

    source.onended = () => {
      playbackSourcesRef.current =
        playbackSourcesRef.current.filter(item => item !== source);

      if (playbackSourcesRef.current.length === 0) {
        setSpeaking(false);
      }
    };

    setSpeaking(true);
    source.start(startAt);
  };

  const stopPlayback = () => {
    playbackSourcesRef.current.forEach(source => {
      try {
        source.stop();
      } catch {}
    });

    playbackSourcesRef.current = [];
    nextPlayTimeRef.current =
      audioContextRef.current?.currentTime || 0;

    setSpeaking(false);
  };

  const startMicrophone = async () => {
    const socket = socketRef.current;

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      throw new Error("Voice connection is not ready.");
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    });

    streamRef.current = stream;

    const context = audioContextRef.current;

    await context.resume();

    const source = context.createMediaStreamSource(stream);
    const processor = context.createScriptProcessor(4096, 1, 1);

    sourceRef.current = source;
    processorRef.current = processor;

    processor.onaudioprocess = event => {
      if (socket.readyState !== WebSocket.OPEN) return;

      const input = event.inputBuffer.getChannelData(0);
      const pcm = convertToPCM16(input, context.sampleRate);

      if (pcm.length > 0) {
        socket.send(pcm.buffer);
      }
    };

    source.connect(processor);
    processor.connect(context.destination);

    setListening(true);
  };

  const startInterview = async () => {
    if (!resumeAnalysis) {
      setError("Please analyze your resume first.");
      return;
    }

    setConnecting(true);
    setError("");
    setMessage("");
    setTranscript([]);
    transcriptRef.current = [];

    try {
      // Create MongoDB interview session
      const sessionResponse = await fetch(VOICE_API_URL, {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          role,
          experience,
          difficulty,
          interviewType: "voice"
        })
      });

      const sessionData = await sessionResponse.json();

      if (!sessionResponse.ok || !sessionData.interviewId) {
        throw new Error(
          sessionData.message || "Unable to create interview."
        );
      }

      setInterviewId(sessionData.interviewId);

      // Get one-time WebSocket ticket
      const ticketResponse = await fetch(
        "http://localhost:5000/api/voice-interview/ticket",
        {
          method: "POST",
          headers
        }
      );

      const ticketData = await ticketResponse.json();

      if (!ticketResponse.ok || !ticketData.ticket) {
        throw new Error(
          ticketData.message || "Unable to create voice ticket."
        );
      }

      const context = new AudioContext({ sampleRate: 24000 });
      audioContextRef.current = context;
      await context.resume();

      const socket = new WebSocket(
        `${VOICE_URL}?ticket=${encodeURIComponent(ticketData.ticket)}`
      );

      socketRef.current = socket;

      socket.onopen = () => {
        socket.send(JSON.stringify({
          role,
          experience,
          difficulty,
          resume_analysis: resumeAnalysis
        }));
      };

      socket.onmessage = async event => {
        try {
          if (typeof event.data !== "string") return;

          const data = JSON.parse(event.data);

          switch (data.type) {
            case "connected":
              setConnected(true);
              setMessage("AI interviewer connected.");
              await startMicrophone();
              break;

            case "audio":
              await playAudio(data.data);
              break;

            case "ai_transcription":
              addTranscript("AI Interviewer", data.text);
              break;

            case "user_transcription":
              addTranscript("You", data.text);
              break;

            case "interrupted":
              stopPlayback();
              break;

            case "turn_complete":
              break;

            case "error":
              setError(data.message || "AI interview error.");
              break;

            default:
              break;
          }
        } catch (err) {
          setError(err.message || "Unable to process AI response.");
        }
      };

      socket.onerror = () => {
        setError("WebSocket connection failed. Check your backend and AI engine.");
      };

      socket.onclose = () => {
        setConnected(false);
        setListening(false);
        setSpeaking(false);
      };

    } catch (err) {
      cleanupVoice();
      setError(err.message || "Unable to start interview.");
    } finally {
      setConnecting(false);
    }
  };


const finishInterview = async () => {
  if (!interviewId) {
    setError("Interview session not found.");
    return;
  }
 console.log(
  "FINAL TRANSCRIPT DATA:",
  JSON.stringify(transcriptRef.current, null, 2)
);
  cleanupVoice();
  setError("");
  setMessage("Saving conversation and generating final evaluation...");

  try {
    // Step 1: Save transcript
    const saveResponse = await fetch(
     `${VOICE_API_URL}/${interviewId}/conversation`,
       {
      method: "PATCH",
        headers: {
          ...headers,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          conversation: transcriptRef.current
        })
      }
    );

    const saveText = await saveResponse.text();
    let saveData;

    try {
      saveData = JSON.parse(saveText);
    } catch {
      throw new Error(
        `Transcript API returned HTML instead of JSON. HTTP ${saveResponse.status}`
      );
    }

    if (!saveResponse.ok) {
      throw new Error(saveData.message || "Transcript saving failed.");
    }

    // Step 2: Generate final evaluation and complete interview
 const response = await fetch(
  `${VOICE_API_URL}/${interviewId}/complete`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${authToken}`,
      "Content-Type": "application/json",
    },
  }
  );

    const responseText = await response.text();
    console.log("Completion API status:", response.status);
    console.log("Completion API response:", responseText);

    let data;

    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error(
        `Completion API returned HTML instead of JSON. HTTP ${response.status}. Check backend route and logs.`
      );
    }

    if (!response.ok) {
      throw new Error(data.message || "Interview completion failed.");
    }

    // Step 3: Show evaluation
    setEvaluation(data.finalEvaluation || null);
    setMessage("Interview completed successfully!");
    setInterviewId(null);

    await onRefresh?.();

  } catch (err) {
    console.error("Finish Interview Error:", err);
    setError(err.message || "Unable to finish interview.");
  }
};


  const [tab, setTab] = useState("new");
  const [expandedId, setExpandedId] = useState(null);

  const voiceInterviews = interviews.filter((item) => item.interviewType === "voice");
  const completedVoice = voiceInterviews.filter((item) => item.status === "completed").length;
  const inProgressVoice = voiceInterviews.length - completedVoice;
  const completionRate = voiceInterviews.length
    ? Math.round((completedVoice / voiceInterviews.length) * 100)
    : 0;
  const lastSession = voiceInterviews.reduce((latest, item) => {
    const time = new Date(item.startedAt || item.createdAt).getTime();
    return Number.isNaN(time) ? latest : Math.max(latest, time);
  }, 0);

  const connectionState = connected ? "live" : connecting ? "connecting" : "offline";
  const connectionLabel = connected ? "Connected" : connecting ? "Connecting" : "Offline";
  const waveTone = speaking ? "ai" : listening ? "user" : "idle";
  const showTranscript = connected || transcript.length > 0;

  const stats = [
    { label: "Total voice interviews", value: voiceInterviews.length },
    { label: "Completed", value: completedVoice },
    { label: "In progress", value: inProgressVoice },
    { label: "Completion rate", value: `${completionRate}%` },
  ];

  return (
    <div className="page voice-page">
      <button type="button" className="btn btn-ghost btn-sm back-button" onClick={onBack}>
        <ArrowLeft size={15} /> Back to dashboard
      </button>

      <header className="page-header fade-up">
        <div>
          <span className="eyebrow">Real-time AI conversation</span>
          <h1>Voice Interview</h1>
          <p>Talk naturally with your AI interviewer. It listens, responds and asks relevant follow-up questions.</p>
        </div>

        <div className="segmented" role="tablist" aria-label="Voice interview sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "new"}
            className={tab === "new" ? "active" : ""}
            onClick={() => setTab("new")}
          >
            <Mic size={15} /> New interview
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "history"}
            className={tab === "history" ? "active" : ""}
            onClick={() => setTab("history")}
          >
            <BarChart3 size={15} /> History & analytics
          </button>
        </div>
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} className="alert-icon" />
          <span>{error}</span>
          <button type="button" className="alert-dismiss" onClick={() => setError("")} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}

      {message && !error && (
        <div className="alert alert-info" role="status">
          <CheckCircle2 size={18} className="alert-icon" />
          <span>{message}</span>
        </div>
      )}

      {tab === "new" && (
        <>
          {!resumeAnalysis && (
            <section className="card setup-panel voice-setup">
              <div className="panel-title">
                <span className="step-badge">01</span>
                <div>
                  <h2>Configure your interview</h2>
                  <p>Share your resume so the interviewer can ask about your real experience.</p>
                </div>
              </div>

              <div className="form-stack">
                <div className="form-row three">
                  <div className="field">
                    <label className="field-label" htmlFor="voice-role">Job role</label>
                    <input
                      id="voice-role"
                      className="field-input"
                      value={role}
                      onChange={e => setRole(e.target.value)}
                    />
                  </div>

                  <div className="field">
                    <label className="field-label" htmlFor="voice-experience">Experience</label>
                    <select
                      id="voice-experience"
                      className="field-input"
                      value={experience}
                      onChange={e => setExperience(e.target.value)}
                    >
                      <option>Fresher</option>
                      <option>0-1 Years</option>
                      <option>1-3 Years</option>
                      <option>3-5 Years</option>
                      <option>5+ Years</option>
                    </select>
                  </div>

                  <div className="field">
                    <label className="field-label" htmlFor="voice-difficulty">Difficulty</label>
                    <select
                      id="voice-difficulty"
                      className="field-input"
                      value={difficulty}
                      onChange={e => setDifficulty(e.target.value)}
                    >
                      <option>Easy</option>
                      <option>Medium</option>
                      <option>Hard</option>
                    </select>
                  </div>
                </div>

                <div className="field">
                  <span className="field-label">Resume (PDF or DOCX, up to 5 MB)</span>
                  <label className={`dropzone ${resumeFile ? "has-file" : ""}`}>
                    <input
                      type="file"
                      accept=".pdf,.docx"
                      className="visually-hidden"
                      onChange={e => setResumeFile(e.target.files?.[0] || null)}
                    />
                    <span className="dropzone-icon"><FileUp size={22} /></span>
                    <strong>{resumeFile ? resumeFile.name : "Choose your resume"}</strong>
                    <span>{resumeFile ? "Click to choose a different file" : "PDF or DOCX"}</span>
                  </label>
                </div>

                <div className="button-row">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={analyzeResume}
                    disabled={!resumeFile || loadingResume}
                  >
                    {loadingResume ? <><span className="spinner" aria-hidden="true" /> Analyzing…</> : "Analyze resume"}
                  </button>
                </div>
              </div>
            </section>
          )}

          {resumeAnalysis && (
            <div className="voice-layout">
              {!connected && !transcript.length && (
                <section className="card voice-ready">
                  <span className="voice-ready-icon"><Bot size={30} /></span>
                  <h2>Your interviewer is ready</h2>
                  <p>
                    Your resume is analyzed for <strong>{role}</strong> · {experience} · {difficulty}.
                    Allow microphone access when prompted to begin.
                  </p>

                  <div className="voice-ready-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-lg"
                      onClick={startInterview}
                      disabled={connecting}
                    >
                      {connecting ? <><span className="spinner" aria-hidden="true" /> Connecting…</> : <>Start voice interview <ArrowRight size={18} /></>}
                    </button>

                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={connecting}
                      onClick={() => {
                        setResumeAnalysis(null);
                        setResumeFile(null);
                        setMessage("");
                      }}
                    >
                      <RefreshCw size={15} /> Use a different resume
                    </button>
                  </div>
                </section>
              )}

              {showTranscript && (
                <section className="card live-session">
                  <div className="live-stage">
                    <div className="live-status-row">
                      <span className={`conn-pill ${connectionState}`}>
                        <span className="status-dot" /> {connectionLabel}
                      </span>
                      <span className={`mic-pill ${listening ? "on" : ""}`}>
                        {listening ? <Mic size={14} /> : <MicOff size={14} />}
                        {listening ? "Mic on" : connected ? "Mic starting" : "Mic off"}
                      </span>
                    </div>

                    <div className={`ai-avatar ${speaking ? "speaking" : ""}`} aria-hidden="true">
                      <span className="avatar-ring" />
                      <Bot size={36} />
                    </div>

                    <h2 className="live-title">
                      {connected
                        ? speaking
                          ? "AI interviewer is speaking"
                          : listening
                            ? "Listening to your answer"
                            : "Connecting microphone"
                        : "Interview ended"}
                    </h2>

                    <div className={`waveform ${waveTone}`} aria-hidden="true">
                      {Array.from({ length: 32 }, (_, index) => (
                        <span key={index} style={{ animationDelay: `${(index % 8) * 0.09}s` }} />
                      ))}
                    </div>

                    <p className="live-hint">
                      {connected
                        ? "Speak naturally. You can interrupt the AI and ask questions at any time."
                        : "The conversation has been saved for your report."}
                    </p>

                    {connected && (
                      <button type="button" className="btn btn-danger btn-block" onClick={finishInterview}>
                        End interview
                      </button>
                    )}
                  </div>

                  <div className="live-transcript">
                    <div className="transcript-head">
                      <h3>Conversation</h3>
                      <span className="badge badge-neutral">{transcript.length} messages</span>
                    </div>

                    <div className="transcript transcript-scroll" aria-live="polite">
                      {transcript.length === 0 ? (
                        <p className="muted">Waiting for the interviewer…</p>
                      ) : (
                        transcript.map((item, index) => {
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
                        })
                      )}
                    </div>
                  </div>
                </section>
              )}

              {evaluation && (
                <section className="card report-block-card">
                  <div className="panel-title">
                    <span className="result-icon"><Check size={18} /></span>
                    <div>
                      <h2>Final interview evaluation</h2>
                      <p>Your overall feedback from this session.</p>
                    </div>
                  </div>
                  <EvaluationView value={evaluation} />
                </section>
              )}
            </div>
          )}
        </>
      )}

      {tab === "history" && (
        <>
          <section className="stats-grid">
            {stats.map((stat) => (
              <div className="card stat-card" key={stat.label}>
                <div>
                  <p>{stat.label}</p>
                  <strong>{loadingHistory ? "—" : stat.value}</strong>
                </div>
              </div>
            ))}
            <div className="card stat-card">
              <div>
                <p>Last session</p>
                <strong className="stat-small">
                  {loadingHistory || !lastSession ? "—" : new Date(lastSession).toLocaleDateString()}
                </strong>
              </div>
            </div>
          </section>

          <div className="dashboard-grid">
            <ActivityChart items={voiceInterviews} title="Voice sessions over time" />

            <div className="card analytics-card">
              <h3>Performance overview</h3>
              <p>Breakdown of your voice sessions by status.</p>

              <div className="progress-stack">
                <div>
                  <div className="progress-label">
                    <span>Completed</span><strong>{completedVoice}</strong>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${voiceInterviews.length ? (completedVoice / voiceInterviews.length) * 100 : 0}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="progress-label">
                    <span>In progress</span><strong>{inProgressVoice}</strong>
                  </div>
                  <div className="progress-track warm">
                    <div
                      className="progress-fill"
                      style={{ width: `${voiceInterviews.length ? (inProgressVoice / voiceInterviews.length) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              </div>

              <button type="button" className="btn btn-primary btn-block analytics-cta" onClick={() => setTab("new")}>
                <Mic size={16} /> Start new voice interview
              </button>
            </div>
          </div>

          <section className="section">
            <div className="section-head">
              <div>
                <span className="eyebrow">Interview history</span>
                <h2>Voice sessions</h2>
                <p>Open a report to review the full transcript and evaluation.</p>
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
              <div className="card empty-state">
                <span className="spinner spinner-lg" aria-hidden="true" />
                <p>Loading voice interviews…</p>
              </div>
            ) : voiceInterviews.length === 0 ? (
              <div className="card empty-state">
                <span className="empty-state-icon"><Mic size={22} /></span>
                <h3>No voice interviews yet</h3>
                <p>Start a conversation with your AI interviewer to build your history.</p>
                <button type="button" className="btn btn-primary" onClick={() => setTab("new")}>
                  Start voice interview
                </button>
              </div>
            ) : (
              <ul className="voice-history">
                {voiceInterviews.map((item) => {
                  const isExpanded = expandedId === item.interviewId;
                  const isCompleted = item.status === "completed";

                  return (
                    <li className="card voice-history-item" key={item.interviewId}>
                      <div className="voice-history-row">
                        <span className="activity-icon voice"><Mic size={16} /></span>

                        <div className="activity-info">
                          <h4>{item.role}</h4>
                          <p>{item.experience} · {item.difficulty}</p>
                          <small>
                            <Clock size={12} /> {formatDate(item.startedAt)}
                          </small>
                        </div>

                        <span className={`badge ${isCompleted ? "badge-success" : "badge-warning"}`}>
                          {item.status}
                        </span>

                        <div className="voice-history-actions">
                          {isCompleted && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => setExpandedId(isExpanded ? null : item.interviewId)}
                              aria-expanded={isExpanded}
                            >
                              {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                              {isExpanded ? "Hide" : "Quick view"}
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => onOpenReport?.(item.interviewId)}
                            disabled={loadingDetails}
                          >
                            <Eye size={15} /> View report
                          </button>
                        </div>
                      </div>

                      {isCompleted && isExpanded && (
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
          </section>
        </>
      )}
    </div>
  );
}

export default VoiceInterview;
