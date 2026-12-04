import mongoose from "mongoose";

const reminderSchema = new mongoose.Schema(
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
      maxlength: 150,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
    remindAt: {
      type: Date,
      required: true,
      index: true,
    },
    timezone: {
      type: String,
      default: "Asia/Kolkata",
    },
    status: {
      type: String,
      enum: ["scheduled", "sent", "dismissed", "cancelled"],
      default: "scheduled",
      index: true,
    },
    repeat: {
      type: String,
      enum: ["none", "daily", "weekly", "monthly", "yearly"],
      default: "none",
    },
    linkedEntityType: {
      type: String,
      enum: ["task", "event", "goal", null],
      default: null,
    },
    linkedEntityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    lastSentAt: {
      type: Date,
      default: null,
    },

    // Scheduler processing lock.
    processingAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

reminderSchema.index({
  userId: 1,
  status: 1,
  remindAt: 1,
});

reminderSchema.index({
  status: 1,
  remindAt: 1,
  processingAt: 1,
});

export default mongoose.model("Reminder", reminderSchema);
