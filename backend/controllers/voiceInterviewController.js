import mongoose from "mongoose";
import axios from "axios";
import VoiceInterview from "../models/VoiceInterview.js";


export const createVoiceInterview = async (req, res) => {
  try {
    const { role, experience, difficulty, resumeAnalysis = null } = req.body;
    if (!role?.trim() || !experience || !difficulty) {
      return res.status(400).json({ status: "error", message: "Role, experience and difficulty are required." });
    }
    const interview = await VoiceInterview.create({
      user: req.user._id,
      role: role.trim(), experience, difficulty, resumeAnalysis
    });
    return res.status(201).json({ status: "success", interviewId: interview._id, interviewType: "voice" });
  } catch (error) {
    console.error("Create Voice Interview Error:", error);
    return res.status(500).json({ status: "error", message: "Unable to create voice interview." });
  }
};

export const getVoiceInterviews = async (req, res) => {
  try {
    const interviews = await VoiceInterview.find({ user: req.user._id })
      .select(
       "role experience difficulty status startedAt completedAt createdAt conversation finalEvaluation"
      )
      .sort({ createdAt: -1 });
    const history = interviews.map(item => ({
      interviewId: item._id, role: item.role, experience: item.experience,
      difficulty: item.difficulty, interviewType: "voice", status: item.status,finalEvaluation: item.finalEvaluation, totalTurns: item.conversation.length,
      startedAt: item.startedAt, completedAt: item.completedAt, createdAt: item.createdAt
    }));
    return res.json({ status: "success", interviews: history });
  } catch (error) {
    console.error("Voice History Error:", error);
    return res.status(500).json({ status: "error", message: "Unable to fetch voice interview history." });
  }
};

export const getVoiceInterviewById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid interview ID." });
    const interview = await VoiceInterview.findOne({ _id: req.params.id, user: req.user._id });
    if (!interview) return res.status(404).json({ message: "Voice interview not found." });
    return res.json({ status: "success", interview, conversation: interview.conversation, finalEvaluation: interview.finalEvaluation });
  } catch (error) {
    console.error("Voice Details Error:", error);
    return res.status(500).json({ message: "Unable to fetch voice interview details." });
  }
};

export const saveVoiceTranscript = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid interview ID." });
    const interview = await VoiceInterview.findOne({ _id: req.params.id, user: req.user._id });
    if (!interview) return res.status(404).json({ message: "Voice interview not found." });
    if (interview.status === "completed") return res.status(400).json({ message: "Interview is already completed." });
    if (!Array.isArray(req.body.conversation)) return res.status(400).json({ message: "Invalid conversation data." });
    interview.conversation = req.body.conversation
      .filter(item => ["AI Interviewer", "You"].includes(item.speaker) && typeof item.text === "string" && item.text.trim())
      .map(item => ({ speaker: item.speaker, text: item.text.trim(), createdAt: item.createdAt ? new Date(item.createdAt) : new Date() }));
    await interview.save();
    return res.json({ status: "success", message: "Voice transcript saved.", count: interview.conversation.length });
  } catch (error) {
    console.error("Save Voice Transcript Error:", error);
    return res.status(500).json({ message: "Unable to save voice transcript." });
  }
};

export const completeVoiceInterview = async (req, res) => {
  try {
     const AI_ENGINE_URL = process.env.AI_ENGINE_URL;
      console.log("AI_ENGINE_URL:", AI_ENGINE_URL);
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid interview ID." });
    const interview = await VoiceInterview.findOne({ _id: req.params.id, user: req.user._id });
    if (!interview) return res.status(404).json({ message: "Voice interview not found." });
    if (interview.status === "completed") return res.status(400).json({ message: "Interview is already completed." });
    const hasCandidateAnswer = interview.conversation.some(item => item.speaker === "You" && item.text.trim());
    if (!hasCandidateAnswer) return res.status(400).json({ message: "Cannot complete without a candidate response." });
    if (!AI_ENGINE_URL) return res.status(503).json({ message: "AI Engine URL is not configured." });

    const transcript = interview.conversation.map(item => `${item.speaker}: ${item.text}`).join("\n");
    let aiResponse;
    try {
      aiResponse = await axios.post(`${AI_ENGINE_URL}/voice/evaluate`, { role: interview.role, transcript }, { timeout: 120000 });
    } catch (error) {
      console.error("Voice Final Evaluation Error:", error.response?.data || error.message);
      return res.status(502).json({ message: "Transcript saved, but final evaluation failed. You can retry." });
    }
    interview.finalEvaluation = aiResponse.data.evaluation;
    interview.status = "completed";
    interview.completedAt = new Date();
    await interview.save();
    return res.json({ status: "success", message: "Voice interview completed.", interviewId: interview._id, finalEvaluation: interview.finalEvaluation, completedAt: interview.completedAt });
  } catch (error) {
    console.error("Complete Voice Interview Error:", error);
    return res.status(500).json({ message: "Unable to complete voice interview." });
  }
};
