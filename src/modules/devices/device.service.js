import Device from "./device.model.js";
import { AppError } from "../../utils/appError.js";

export const registerDevice = async (userId, data) => {
  const device = await Device.findOneAndUpdate(
    {
      userId,
      deviceId: data.deviceId,
    },
    {
      $set: {
        ...data,
        platform: "android",
        isActive: true,
        lastActiveAt: new Date(),
      },
      $setOnInsert: {
        userId,
      },
    },
    {
      upsert: true,
      new: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );

  return device;
};

export const listDevices = async (userId) => {
  return Device.find({ userId }).sort({ lastActiveAt: -1 }).lean();
};

export const getDevice = async (userId, deviceId) => {
  const device = await Device.findOne({
    _id: deviceId,
    userId,
  }).lean();

  if (!device) {
    throw new AppError("Device not found.", 404);
  }

  return device;
};

export const updateDevice = async (userId, deviceId, data) => {
  if (Object.keys(data).length === 0) {
    throw new AppError("Provide at least one field to update.", 400);
  }

  const device = await Device.findOneAndUpdate(
    {
      _id: deviceId,
      userId,
    },
    {
      $set: data,
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!device) {
    throw new AppError("Device not found.", 404);
  }

  return device;
};

export const removeDevice = async (userId, deviceId) => {
  const device = await Device.findOneAndDelete({
    _id: deviceId,
    userId,
  });

  if (!device) {
    throw new AppError("Device not found.", 404);
  }

  return true;
};
