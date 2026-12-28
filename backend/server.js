import "dotenv/config";
import bcrypt from "bcryptjs";
import User from "./models/Users.js";
import axios from "axios";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import FormData from "form-data";
import mongoose from "mongoose";
import dns from "node:dns";
import jwt from "jsonwebtoken";
import authMiddleware from "./middleware/authMiddleware.js";
import Interview from "./models/Interview.js";
import voiceInterviewRoutes from "./routes/voiceInterviewRoutes.js";
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import WebSocket, { WebSocketServer } from "ws";

dotenv.config();

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({
  noServer: true
});

const voiceTickets = new Map();

// WebSocket Proxy: React -> Node.js -> Python FastAPI
server.on("upgrade", (request, socket, head) => {
  const requestUrl = new URL(
    request.url,
    `http://${request.headers.host}`
  );

  // Accept only the voice interview WebSocket route
  if (requestUrl.pathname !== "/api/voice-interview") {
    socket.destroy();
    return;
  }

  // Check frontend origin
  const origin = request.headers.origin;

  if (origin !== "http://localhost:5173") {
    socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
    socket.destroy();
    return;
  }

  // Get one-time ticket
  const ticket = requestUrl.searchParams.get("ticket");
  const ticketData = voiceTickets.get(ticket);

  if (
    !ticket ||
    !ticketData ||
    ticketData.expiresAt <= Date.now()
  ) {
    if (ticket) voiceTickets.delete(ticket);

    socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
    socket.destroy();
    return;
  }

  // Consume ticket immediately: it cannot be reused
  voiceTickets.delete(ticket);

  if (!AI_ENGINE_URL) {
    socket.write("HTTP/1.1 503 Service Unavailable\r\n\r\n");
    socket.destroy();
    return;
  }

  // Convert Python HTTP URL to WebSocket URL
  const pythonWsUrl =
    `${AI_ENGINE_URL.replace(/^http/, "ws").replace(/\/$/, "")}/ws/voice-interview`;

  const pythonSocket = new WebSocket(pythonWsUrl);

  let clientSocket = null;
  let connectionHandled = false;

  // Avoid hanging if Python does not connect
  const connectionTimeout = setTimeout(() => {
    if (!connectionHandled) {
      connectionHandled = true;
      pythonSocket.terminate();

      socket.write("HTTP/1.1 502 Bad Gateway\r\n\r\n");
      socket.destroy();
    }
  }, 10000);

  pythonSocket.on("open", () => {
    if (connectionHandled || socket.destroyed) {
      pythonSocket.close();
      return;
    }

    connectionHandled = true;
    clearTimeout(connectionTimeout);

    // Upgrade browser connection after Python is ready
    wss.handleUpgrade(request, socket, head, (ws) => {
      clientSocket = ws;

      console.log(
        `Voice WebSocket connected for user: ${ticketData.userId}`
      );

      // Browser -> Python
      ws.on("message", (data, isBinary) => {
        if (pythonSocket.readyState === WebSocket.OPEN) {
          pythonSocket.send(data, { binary: isBinary });
        }
      });

      // Python -> Browser
      pythonSocket.on("message", (data, isBinary) => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(data, { binary: isBinary });
        }
      });

      // Close both connections together
      ws.on("close", () => {
        if (pythonSocket.readyState === WebSocket.OPEN) {
          pythonSocket.close();
        }
      });

      pythonSocket.on("close", () => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.close();
        }
      });

      ws.on("error", (error) => {
        console.error("Browser WebSocket Error:", error.message);
        pythonSocket.terminate();
      });

      pythonSocket.on("error", (error) => {
        console.error("Python WebSocket Error:", error.message);

        if (ws.readyState === WebSocket.OPEN) {
          ws.close(1011, "AI Engine connection error");
        }
      });
    });
  });

  pythonSocket.on("error", (error) => {
    console.error("Python Connection Error:", error.message);

    if (!connectionHandled) {
      connectionHandled = true;
      clearTimeout(connectionTimeout);

      if (!socket.destroyed) {
        socket.write("HTTP/1.1 502 Bad Gateway\r\n\r\n");
        socket.destroy();
      }
    }
  });
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [".pdf", ".docx"];
    const extension = file.originalname
      .toLowerCase()
      .slice(file.originalname.lastIndexOf("."));

    if (allowedTypes.includes(extension)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF and DOCX files are supported."));
    }
  }
});

app.use(cors({
  origin: "http://localhost:5173"
}));

app.use(express.json());

// Voice Interview has its own model, controller and API namespace.
app.use("/api/voice-interviews", voiceInterviewRoutes);

const AI_ENGINE_URL = process.env.AI_ENGINE_URL;

// Backend health check
app.get("/", (req, res) => {
  res.json({
    message: "InterviewArena Backend is running"
  });
});


// Resume Analysis API
app.post(
  "/api/interview/resume",
  authMiddleware,
  upload.single("file"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          status: "error",
          message: "Please upload a PDF or DOCX resume."
        });
      }

      const formData = new FormData();

      formData.append("file", req.file.buffer, {
        filename: req.file.originalname,
        contentType: req.file.mimetype
      });

      const response = await axios.post(
        `${AI_ENGINE_URL}/resume/analyze`,
        formData,
        {
          headers: formData.getHeaders(),
          maxBodyLength: Infinity
        }
      );

      res.status(200).json(response.data);

    } catch (error) {
      console.error("Resume Upload Error:", error.message);

      res.status(502).json({
        status: "error",
        message: "Unable to analyze resume."
      });
    }
  }
);


// Generate Interview Question API
app.post(
  "/api/interview/question",
  authMiddleware,
  async (req, res) => {
    try {
      const response = await axios.post(
        `${AI_ENGINE_URL}/question`,
        req.body
      );

      res.status(200).json(response.data);

    } catch (error) {
      console.error("Question API Error:", error.message);

      res.status(502).json({
        status: "error",
        message: "Unable to connect to AI Engine"
      });
    }
  }
);


// Evaluate Answer API
app.post(
  "/api/interview/evaluate",
  authMiddleware,
  async (req, res) => {
    try {
      const response = await axios.post(
        `${AI_ENGINE_URL}/evaluate`,
        req.body
      );

      res.status(200).json(response.data);

    } catch (error) {
      console.error("Evaluation API Error:", error.message);

      res.status(502).json({
        status: "error",
        message: "Unable to connect to AI Engine"
      });
    }
  }
);



app.post("/api/auth/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        status: "error",
        message: "All fields are required."
      });
    }

    // Check password length
    if (password.length < 8) {
      return res.status(400).json({
        status: "error",
        message: "Password must be at least 8 characters."
      });
    }

    // Check existing user
    const existingUser = await User.findOne({
      email: email.toLowerCase().trim()
    });

    if (existingUser) {
      return res.status(409).json({
        status: "error",
        message: "Email already registered."
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword
    });

    res.status(201).json({
      status: "success",
      message: "Registration successful.",
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email
      }
    });

  } catch (error) {
    console.error("Signup Error:", error.message);

    res.status(500).json({
      status: "error",
      message: "Unable to register user."
    });
  }
});


app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check required fields
    if (!email || !password) {
      return res.status(400).json({
        status: "error",
        message: "Email and password are required."
      });
    }

    // Find user
    const user = await User.findOne({
      email: email.toLowerCase().trim()
    });

    if (!user) {
      return res.status(401).json({
        status: "error",
        message: "Invalid email or password."
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        status: "error",
        message: "Invalid email or password."
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.status(200).json({
      status: "success",
      message: "Login successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error("Login Error:", error.message);

    res.status(500).json({
      status: "error",
      message: "Unable to login."
    });
  }
});


app.get("/api/auth/profile", authMiddleware, (req, res) => {
  res.status(200).json({
    status: "success",
    message: "Profile fetched successfully.",
    user: req.user
  });
});

// Generate One-Time Voice Interview Ticket
app.post(
  "/api/voice-interview/ticket",
  authMiddleware,
  (req, res) => {
    try {
      // Remove expired tickets
      const now = Date.now();

      for (const [ticket, data] of voiceTickets.entries()) {
        if (data.expiresAt <= now) {
          voiceTickets.delete(ticket);
        }
      }

      // Generate secure random ticket
      const ticket = randomBytes(32).toString("hex");

      // Store ticket for 60 seconds
      voiceTickets.set(ticket, {
        userId: req.user._id.toString(),
        expiresAt: now + 60 * 1000
      });

      res.status(200).json({
        status: "success",
        ticket,
        expiresIn: 60
      });

    } catch (error) {
      console.error("Voice Ticket Error:", error.message);

      res.status(500).json({
        status: "error",
        message: "Unable to generate voice interview ticket."
      });
    }
  }
);

// Create New Interview Session
app.post("/api/interviews", authMiddleware, async (req, res) => {
  try {
    const {
      role,
      experience,
      difficulty,
      interviewType = "classic"
    } = req.body;

    if (!role || !experience || !difficulty) {
      return res.status(400).json({
        status: "error",
        message: "Role, experience and difficulty are required."
      });
    }

    if (!["classic", "voice"].includes(interviewType)) {
      return res.status(400).json({
        status: "error",
        message: "Invalid interview type."
      });
    }

    const interview = await Interview.create({
      user: req.user._id,
      role,
      experience,
      difficulty,
      interviewType
    });

    res.status(201).json({
      status: "success",
      message: "Interview session created successfully.",
      interviewId: interview._id,
      interviewType: interview.interviewType
    });

  } catch (error) {
    console.error("Create Interview Error:", error.message);

    res.status(500).json({
      status: "error",
      message: "Unable to create interview session."
    });
  }
});


// Save one Classic Interview question, answer and evaluation
app.post(
  "/api/interviews/:interviewId/questions",
  authMiddleware,
  async (req, res) => {
    try {
      const interview = await Interview.findOne({
        _id: req.params.interviewId,
        user: req.user._id
      });

      if (!interview) {
        return res.status(404).json({
          status: "error",
          message: "Interview session not found."
        });
      }

      if (interview.interviewType !== "classic") {
        return res.status(400).json({
          status: "error",
          message: "Questions can only be saved to a Classic Interview."
        });
      }

      if (interview.status === "completed") {
        return res.status(400).json({
          status: "error",
          message: "Interview is already completed."
        });
      }

      const { question, answer, answerType, language, evaluation } = req.body;

      if (!question?.trim() || !answer?.trim() || !evaluation) {
        return res.status(400).json({
          status: "error",
          message: "Question, answer and evaluation are required."
        });
      }

      if (!["technical", "coding", "hr"].includes(answerType)) {
        return res.status(400).json({
          status: "error",
          message: "Invalid answer type."
        });
      }

      interview.questions.push({
        question: question.trim(),
        answer: answer.trim(),
        answerType,
        language: language || "",
        evaluation
      });

      await interview.save();

      return res.status(201).json({
        status: "success",
        message: "Classic interview answer saved successfully.",
        totalQuestions: interview.questions.length
      });
    } catch (error) {
      console.error("Classic Answer Save Error:", error);
      return res.status(500).json({
        status: "error",
        message: "Unable to save interview answer."
      });
    }
  }
);


app.post(
  "/api/interviews/:interviewId/conversation",
  authMiddleware,
  async (req, res) => {
    try {
      const interview = await Interview.findOne({
        _id: req.params.interviewId,
        user: req.user._id
      });

      if (!interview) {
        return res.status(404).json({
          message: "Interview not found."
        });
      }

      if (interview.interviewType !== "voice") {
        return res.status(400).json({
          status: "error",
          message: "Conversation can only be saved to a Voice Interview."
        });
      }

      if (interview.status === "completed") {
        return res.status(400).json({
          message: "Interview already completed."
        });
      }

      const conversation = req.body.conversation;

      if (!Array.isArray(conversation)) {
        return res.status(400).json({
          message: "Invalid conversation data."
        });
      }

      interview.conversation = conversation.filter(item =>
        ["AI Interviewer", "You"].includes(item.speaker) &&
        item.text?.trim()
      );

      await interview.save();

      return res.status(200).json({
        status: "success",
        message: "Conversation saved successfully.",
        count: interview.conversation.length
      });

    } catch (error) {
      console.error("Conversation Save Error:", error);

      return res.status(500).json({
        message: "Unable to save conversation."
      });
    }
  }
);




app.patch(
  "/api/interviews/:interviewId/complete",
  authMiddleware,
  async (req, res) => {
    try {
      const interview = await Interview.findOne({
        _id: req.params.interviewId,
        user: req.user._id
      });

      if (!interview) {
        return res.status(404).json({
          status: "error",
          message: "Interview session not found."
        });
      }

      if (interview.status === "completed") {
        return res.status(400).json({
          status: "error",
          message: "Interview is already completed."
        });
      }

      const hasClassicAnswers = interview.questions.length > 0;
      const hasVoiceConversation = interview.conversation.some(
        item => item.speaker === "You" && item.text?.trim()
      );

      if (interview.interviewType === "classic" && !hasClassicAnswers) {
        return res.status(400).json({
          status: "error",
          message: "Cannot complete a Classic Interview without evaluated answers."
        });
      }

      if (interview.interviewType === "voice" && !hasVoiceConversation) {
        return res.status(400).json({
          status: "error",
          message: "Cannot complete a Voice Interview without a candidate response."
        });
      }

      // Generate final evaluation only for Voice Interview
      if (interview.interviewType === "voice") {
        const transcript = interview.conversation
          .map(item => `${item.speaker}: ${item.text}`)
          .join("\n");

        try {
          const aiResponse = await axios.post(
            `${AI_ENGINE_URL}/evaluate`,
            {
              answer_type: "voice",
              question: `Evaluate the candidate's complete ${interview.role} interview. Assess technical knowledge, communication, confidence, relevance of answers, strengths, weaknesses and areas for improvement. Provide an overall score and detailed final feedback.`,
              answer: transcript,
              role: interview.role,
              language: "English",
              execution_results: "Not applicable"
            }
          );
          interview.finalEvaluation = aiResponse.data.evaluation || aiResponse.data;

        } catch (aiError) {
          console.error(
            "Final Evaluation Error:",
            aiError.response?.data || aiError.message
          );

          return res.status(502).json({
            status: "error",
            message: "Interview transcript saved, but final evaluation failed. Please try again."
          });
        }
      }

      interview.status = "completed";
      interview.completedAt = new Date();

      await interview.save();

      res.status(200).json({
        status: "success",
        message: "Interview completed successfully.",
        interviewId: interview._id,
        finalEvaluation: interview.finalEvaluation,
        completedAt: interview.completedAt
      });

    } catch (error) {
      console.error("Complete Interview Error:", error);

      res.status(500).json({
        status: "error",
        message: "Unable to complete interview."
      });
    }
  }
);




// Get Logged-in User's Interview History
app.get("/api/interviews", authMiddleware, async (req, res) => {
  try {
    const userId = req.user._id;

    const interviews = await Interview.find({
      user: userId
    })
      .select(
        "role experience difficulty interviewType status startedAt completedAt createdAt questions conversation"
      )
      .sort({ createdAt: -1 });

    const history = interviews.map((interview) => ({
      interviewId: interview._id,
      role: interview.role,
      experience: interview.experience,
      difficulty: interview.difficulty,
      interviewType: (
        interview.questions.length === 0 && interview.conversation?.length > 0
          ? "voice"
          : (interview.interviewType || "classic")
      ),
      status: interview.status,
      totalQuestions: interview.questions.length,
      startedAt: interview.startedAt,
      completedAt: interview.completedAt,
      createdAt: interview.createdAt
    }));

    const classicCount = history.filter(
      item => item.interviewType === "classic"
    ).length;

    const voiceCount = history.filter(
      item => item.interviewType === "voice"
    ).length;

    res.status(200).json({
      status: "success",
      totalInterviews: history.length,
      classicCount,
      voiceCount,
      interviews: history
    });

  } catch (error) {
    console.error("Interview History Error:", error.message);

    res.status(500).json({
      status: "error",
      message: "Unable to fetch interview history."
    });
  }
});




app.get(
  "/api/interviews/:interviewId",
  authMiddleware,
  async (req, res) => {
    try {
      const interview = await Interview.findOne({
        _id: req.params.interviewId,
        user: req.user._id
      });

      if (!interview) {
        return res.status(404).json({
          status: "error",
          message: "Interview not found."
        });
      }

      res.status(200).json({
        status: "success",
        interview,
        conversation: interview.conversation,
        finalEvaluation: interview.finalEvaluation
      });

    } catch (error) {
      console.error("Interview Details Error:", error);

      res.status(500).json({
        status: "error",
        message: "Unable to fetch interview details."
      });
    }
  }
);





const PORT = process.env.PORT || 5000;

dns.setServers(["8.8.8.8", "8.8.4.4"]);
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("MongoDB Atlas Connected Successfully!");

    server.listen(PORT, () => {
      console.log(`Backend running at http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB Connection Failed:", error.message);
  });
