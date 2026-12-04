import mongoose from "mongoose";

const deviceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    deviceId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    deviceName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "Android device",
    },
    manufacturer: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },
    model: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    platform: {
      type: String,
      enum: ["android", "ios", "web"],
      default: "android",
    },
    osVersion: {
      type: String,
      trim: true,
      maxlength: 50,
      default: "",
    },
    appVersion: {
      type: String,
      trim: true,
      maxlength: 50,
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastActiveAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

deviceSchema.index({ userId: 1, deviceId: 1 }, { unique: true });

deviceSchema.index({ userId: 1, isActive: 1 });

export default mongoose.model("Device", deviceSchema);
