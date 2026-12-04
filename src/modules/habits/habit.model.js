import mongoose from "mongoose";

const habitSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
    frequency: {
      type: String,
      enum: ["daily", "weekly", "custom"],
      default: "daily",
    },
    weekdays: {
      type: [Number],
      default: [],
      validate: {
        validator: (days) =>
          days.every((day) => Number.isInteger(day) && day >= 0 && day <= 6),
        message: "Weekdays must be numbers from 0 (Sunday) to 6 (Saturday).",
      },
    },
    targetCount: {
      type: Number,
      min: 1,
      default: 1,
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    color: {
      type: String,
      default: "#6750A4",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

habitSchema.index({ userId: 1, isArchived: 1 });

export default mongoose.model("Habit", habitSchema);
