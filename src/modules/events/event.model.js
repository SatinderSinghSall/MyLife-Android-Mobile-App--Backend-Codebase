import mongoose from "mongoose";

const eventReminderSchema = new mongoose.Schema(
  {
    minutesBefore: {
      type: Number,
      min: 0,
      max: 525600,
      required: true,
    },
    sentAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false },
);

const eventSchema = new mongoose.Schema(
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
      maxlength: 5000,
      default: "",
    },
    startAt: {
      type: Date,
      required: true,
      index: true,
    },
    endAt: {
      type: Date,
      required: true,
    },
    allDay: {
      type: Boolean,
      default: false,
    },
    timezone: {
      type: String,
      default: "Asia/Kolkata",
    },
    location: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    color: {
      type: String,
      default: "#6750A4",
    },
    reminders: {
      type: [eventReminderSchema],
      default: [],
    },
    repeat: {
      type: String,
      enum: ["none", "daily", "weekly", "monthly", "yearly"],
      default: "none",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

eventSchema.pre("validate", function () {
  if (this.endAt && this.startAt && this.endAt < this.startAt) {
    this.invalidate("endAt", "Event end must be after its start.");
  }
});

eventSchema.index({ userId: 1, startAt: 1, endAt: 1 });

export default mongoose.model("Event", eventSchema);
