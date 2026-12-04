import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    type: {
      type: String,
      enum: ["expense", "income"],
      required: true,
    },
    icon: {
      type: String,
      default: "category",
    },
    color: {
      type: String,
      default: "#6750A4",
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

categorySchema.index({ userId: 1, type: 1, name: 1 }, { unique: true });

export default mongoose.model("Category", categorySchema);
