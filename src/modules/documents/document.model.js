import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    originalName: {
      type: String,
      required: true,
      maxlength: 255,
    },
    storageKey: {
      type: String,
      required: true,
      select: false,
    },
    mimeType: {
      type: String,
      required: true,
    },
    sizeBytes: {
      type: Number,
      required: true,
      min: 1,
    },
    category: {
      type: String,
      trim: true,
      maxlength: 60,
      default: "General",
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

documentSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model("Document", documentSchema);
