import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import {
  createVoiceInterview,
  getVoiceInterviews,
  getVoiceInterviewById,
  saveVoiceTranscript,
  completeVoiceInterview
} from "../controllers/voiceInterviewController.js";

const router = express.Router();
router.post("/", authMiddleware, createVoiceInterview);
router.get("/", authMiddleware, getVoiceInterviews);
router.get("/:id", authMiddleware, getVoiceInterviewById);
router.patch("/:id/conversation", authMiddleware, saveVoiceTranscript);
router.post("/:id/complete", authMiddleware, completeVoiceInterview);
export default router;
