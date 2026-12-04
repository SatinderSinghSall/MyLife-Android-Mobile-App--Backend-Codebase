import mongoose from "mongoose";
import { AppError } from "../../utils/appError.js";

import {
  registerDevice,
  listDevices,
  getDevice,
  updateDevice,
  removeDevice,
} from "./device.service.js";

import {
  deviceRegisterSchema,
  deviceUpdateSchema,
} from "./device.validation.js";

const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

const validateId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return next(new AppError("Invalid device ID.", 400));
  }

  next();
};

const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    return next(
      new AppError(
        result.error.issues.map((issue) => issue.message).join(", "),
        400,
      ),
    );
  }

  req.body = result.data;
  next();
};

export const register = [
  validateBody(deviceRegisterSchema),
  asyncHandler(async (req, res) => {
    const device = await registerDevice(req.user.id, req.body);

    res.status(200).json({
      success: true,
      message: "Device registered successfully.",
      data: device,
    });
  }),
];

export const list = asyncHandler(async (req, res) => {
  const devices = await listDevices(req.user.id);

  res.status(200).json({
    success: true,
    results: devices.length,
    data: devices,
  });
});

export const details = [
  validateId,
  asyncHandler(async (req, res) => {
    const device = await getDevice(req.user.id, req.params.id);

    res.status(200).json({
      success: true,
      data: device,
    });
  }),
];

export const update = [
  validateId,
  validateBody(deviceUpdateSchema),
  asyncHandler(async (req, res) => {
    const device = await updateDevice(req.user.id, req.params.id, req.body);

    res.status(200).json({
      success: true,
      message: "Device updated successfully.",
      data: device,
    });
  }),
];

export const remove = [
  validateId,
  asyncHandler(async (req, res) => {
    await removeDevice(req.user.id, req.params.id);

    res.status(200).json({
      success: true,
      message: "Device removed successfully.",
    });
  }),
];
