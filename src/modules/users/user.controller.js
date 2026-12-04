import { AppError } from "../../utils/appError.js";

import {
  getMyProfile,
  updateMyProfile,
  getMySettings,
  updateMySettings,
  changeMyPassword,
  getMySessions,
  logoutAllSessions,
  deleteMyAccount,
} from "./user.service.js";

import {
  profileUpdateSchema,
  settingsUpdateSchema,
  changePasswordSchema,
  deleteAccountSchema,
} from "./user.validation.js";

const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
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

export const getProfile = asyncHandler(async (req, res) => {
  const profile = await getMyProfile(req.user.id);

  res.status(200).json({
    success: true,
    data: profile,
  });
});

export const updateProfile = [
  validateBody(profileUpdateSchema),
  asyncHandler(async (req, res) => {
    if (Object.keys(req.body).length === 0) {
      throw new AppError("Provide at least one field to update.", 400);
    }

    const profile = await updateMyProfile(req.user.id, req.body);

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data: profile,
    });
  }),
];

export const getSettings = asyncHandler(async (req, res) => {
  const settings = await getMySettings(req.user.id);

  res.status(200).json({
    success: true,
    data: settings,
  });
});

export const updateSettings = [
  validateBody(settingsUpdateSchema),
  asyncHandler(async (req, res) => {
    if (Object.keys(req.body).length === 0) {
      throw new AppError("Provide at least one setting to update.", 400);
    }

    const settings = await updateMySettings(req.user.id, req.body);

    res.status(200).json({
      success: true,
      message: "Settings updated successfully.",
      data: settings,
    });
  }),
];

export const changePassword = [
  validateBody(changePasswordSchema),
  asyncHandler(async (req, res) => {
    const result = await changeMyPassword(req.user.id, req.body);

    res.status(200).json({
      success: true,
      ...result,
    });
  }),
];

export const listSessions = asyncHandler(async (req, res) => {
  const sessions = await getMySessions(req.user.id);

  res.status(200).json({
    success: true,
    results: sessions.length,
    data: sessions,
  });
});

export const logoutAll = asyncHandler(async (req, res) => {
  const result = await logoutAllSessions(req.user.id);

  res.status(200).json({
    success: true,
    ...result,
  });
});

export const deleteAccount = [
  validateBody(deleteAccountSchema),
  asyncHandler(async (req, res) => {
    const result = await deleteMyAccount(req.user.id, req.body.password);

    res.status(200).json({
      success: true,
      ...result,
    });
  }),
];
