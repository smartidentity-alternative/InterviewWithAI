
import { useState, useEffect, useRef } from "react";
import "../Dashboard.css";

const API_URL = "http://localhost:5000/api/interview";
const HISTORY_URL = "http://localhost:5000/api/interviews";
const VOICE_URL = "ws://localhost:5000/api/voice-interview";

function VoiceInterview({ onBack, authToken, onRefresh }) {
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

  setTranscript(prev => {
    const updated = [...prev];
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
    return updated;
  });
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
      const sessionResponse = await fetch(HISTORY_URL, {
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

  cleanupVoice();
  setError("");
  setMessage("Saving conversation and generating final evaluation...");

  try {
    // Step 1: Save transcript
    const saveResponse = await fetch(
      `${HISTORY_URL}/${interviewId}/conversation`,
      {
        method: "POST",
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
      `${HISTORY_URL}/${interviewId}/complete`,
      {
        method: "PATCH",
        headers: {
          ...headers,
          "Content-Type": "application/json"
        }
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


  return (
    <main className="voice-page">
      <button className="back-button" onClick={onBack}>
        ← Back to Dashboard
      </button>

      <section className="voice-coming-card voice-workspace">
        <div className="voice-large-icon">🎙</div>

        <span className="dashboard-label">
          REAL-TIME AI CONVERSATION
        </span>

        <h1>AI Voice Interview</h1>

        <p>
          Talk naturally with your AI interviewer.
          It listens, understands and asks relevant follow-up questions.
        </p>

        {error && <div className="error-message">{error}</div>}
        {message && <p className="resume-success">{message}</p>}

        {!resumeAnalysis && (
          <div className="voice-setup">
            <h2>Configure Your Interview</h2>

            <div className="form-grid">
              <label>
                Job Role
                <input
                  value={role}
                  onChange={e => setRole(e.target.value)}
                />
              </label>

              <label>
                Experience
                <select
                  value={experience}
                  onChange={e => setExperience(e.target.value)}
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
                  onChange={e => setDifficulty(e.target.value)}
                >
                  <option>Easy</option>
                  <option>Medium</option>
                  <option>Hard</option>
                </select>
              </label>
            </div>

            <label className="voice-file-label">
              Upload Resume (PDF / DOCX)
              <input
                type="file"
                accept=".pdf,.docx"
                onChange={e =>
                  setResumeFile(e.target.files?.[0] || null)
                }
              />
            </label>

            {resumeFile && <p>Selected: {resumeFile.name}</p>}

            <button
              className="mode-button classic-button"
              onClick={analyzeResume}
              disabled={!resumeFile || loadingResume}
            >
              {loadingResume ? "Analyzing..." : "Analyze Resume"}
            </button>
          </div>
        )}

        {resumeAnalysis && (
          <div className="voice-interview-workspace">
            <div className="voice-ready-status">
              <span className="status-dot"></span>
              Resume analyzed
            </div>

            {!connected && (
              <button
                className="mode-button classic-button"
                onClick={startInterview}
                disabled={connecting}
              >
                {connecting ? "Connecting..." : "Start Voice Interview →"}
              </button>
            )}

            {connected && (
              <>
                <div className="voice-microphone-panel">
                  <div className={`voice-mic-circle ${listening ? "listening" : ""}`}>
                    {speaking ? "🔊" : "🎤"}
                  </div>

                  <h2>
                    {speaking
                      ? "AI Interviewer is speaking..."
                      : listening
                        ? "Listening to your answer..."
                        : "Connecting microphone..."}
                  </h2>

                  <p>
                    Speak naturally. You can interrupt the AI
                    and ask questions at any time.
                  </p>
                </div>

                <div className="voice-question-panel">
                  <span className="dashboard-label">
                    LIVE CONVERSATION
                  </span>

                  <div style={{
                    maxHeight: "400px",
                    overflowY: "auto",
                    textAlign: "left",
                    marginTop: "15px"
                  }}>
                    {transcript.map((item, index) => (
                      <div key={index} style={{ marginBottom: "16px" }}>
                        <strong>{item.speaker}</strong>
                        <p>{item.text}</p>
                        <small>{item.time}</small>
                      </div>
                    ))}

                    {transcript.length === 0 && (
                      <p>Waiting for the interviewer...</p>
                    )}
                  </div>
                </div>

              <button
                className="mode-button voice-button"
                onClick={finishInterview}
              >
                Finish Interview
              </button>

              {evaluation && (
                <div className="voice-evaluation-panel">
                  <h2>Final Interview Evaluation</h2>
                  <pre>
                    {typeof evaluation === "string"
                      ? evaluation
                      : JSON.stringify(evaluation, null, 2)}
                  </pre>
                </div>
              )}
              </>
            )}
          </div>
        )}
      </section>
    </main>
  );
}

export default VoiceInterview;
