
import mongoose from "mongoose";

const interviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    interviewType: {
      type: String,
      enum: ["classic", "voice"],
      default: "classic",
      required: true
    },

    role: {
      type: String,
      required: true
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

    // Existing Classic Interview data
    questions: [
      {
        question: {
          type: String,
          required: true
        },
        answer: {
          type: String,
          default: ""
        },
        answerType: {
          type: String,
          enum: ["technical", "coding", "hr"]
        },
        language: {
          type: String,
          default: ""
        },
        evaluation: {
          type: mongoose.Schema.Types.Mixed,
          default: null
        },
        createdAt: {
          type: Date,
          default: Date.now
        }
      }
    ],

    // Real-time Voice Interview transcript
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
    // Final AI-generated interview evaluation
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

const Interview = mongoose.model("Interview", interviewSchema);

export default Interview;
