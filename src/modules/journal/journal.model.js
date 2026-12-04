import mongoose from "mongoose";

const journalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "My Journal",
    },
    content: {
      type: String,
      required: true,
      maxlength: 50000,
    },
    entryDate: {
      type: Date,
      required: true,
    },
    mood: {
      type: String,
      enum: [
        "happy",
        "excited",
        "calm",
        "neutral",
        "sad",
        "stressed",
        "angry",
        "grateful",
      ],
      default: "neutral",
    },
    tags: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

journalSchema.index({ userId: 1, entryDate: -1 });

export default mongoose.model("JournalEntry", journalSchema);
