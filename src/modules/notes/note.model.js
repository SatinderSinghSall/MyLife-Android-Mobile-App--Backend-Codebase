import mongoose from "mongoose";

const noteSchema = new mongoose.Schema(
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
      default: "Untitled",
    },
    content: {
      type: String,
      default: "",
      maxlength: 50000,
    },
    color: {
      type: String,
      default: "#FFFFFF",
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
    isArchived: {
      type: Boolean,
      default: false,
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

noteSchema.index({ userId: 1, isPinned: -1, updatedAt: -1 });

export default mongoose.model("Note", noteSchema);
