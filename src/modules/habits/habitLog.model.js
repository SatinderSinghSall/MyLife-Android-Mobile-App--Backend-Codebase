import mongoose from "mongoose";

const habitLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    habitId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Habit",
      required: true,
      index: true,
    },
    logDate: {
      type: Date,
      required: true,
    },
    completedCount: {
      type: Number,
      min: 0,
      default: 1,
    },
    note: {
      type: String,
      maxlength: 500,
      default: "",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

habitLogSchema.index({ userId: 1, habitId: 1, logDate: 1 }, { unique: true });

export default mongoose.model("HabitLog", habitLogSchema);
