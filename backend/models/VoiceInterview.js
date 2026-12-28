
import mongoose from "mongoose";

const voiceInterviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    role: {
      type: String,
      required: true,
      trim: true
    },

    experience: {
      type: String,
      required: true
    },

    difficulty: {
      type: String,
      required: true
    },

    status: {
      type: String,
      enum: ["in-progress", "completed"],
      default: "in-progress"
    },

    resumeAnalysis: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },

    conversation: [
      {
        speaker: {
          type: String,
          enum: ["AI Interviewer", "You"],
          required: true
        },
        text: {
          type: String,
          required: true
        },
        createdAt: {
          type: Date,
          default: Date.now
        }
      }
    ],

    finalEvaluation: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },

    startedAt: {
      type: Date,
      default: Date.now
    },

    completedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

const VoiceInterview = mongoose.model(
  "VoiceInterview",
  voiceInterviewSchema,
  "voice_interviews"
);

export default VoiceInterview;
