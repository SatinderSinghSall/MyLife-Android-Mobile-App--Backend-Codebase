import bcrypt from "bcrypt";

import User from "./user.model.js";
import RefreshToken from "../auth/models/refreshToken.model.js";

import { env } from "../../config/environment.js";
import { AppError } from "../../utils/appError.js";

const getActiveUser = async (userId) => {
  const user = await User.findOne({
    _id: userId,
    status: "active",
    isEmailVerified: true,
  });

  if (!user) {
    throw new AppError("User account not found or inactive.", 404);
  }

  return user;
};

export const getMyProfile = async (userId) => {
  const user = await getActiveUser(userId);

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    profileImage: user.profileImage,
    isEmailVerified: user.isEmailVerified,
    status: user.status,
    preferences: user.preferences,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  };
};

export const updateMyProfile = async (userId, data) => {
  const user = await getActiveUser(userId);

  if (data.name !== undefined) user.name = data.name;
  if (data.profileImage !== undefined) {
    user.profileImage = data.profileImage;
  }

  await user.save();

  return getMyProfile(userId);
};

export const getMySettings = async (userId) => {
  const user = await getActiveUser(userId);

  return user.preferences;
};

export const updateMySettings = async (userId, data) => {
  const user = await getActiveUser(userId);

  user.preferences = {
    ...user.preferences.toObject(),
    ...data,
  };

  await user.save();

  return user.preferences;
};

export const changeMyPassword = async (userId, data) => {
  const user = await User.findOne({
    _id: userId,
    status: "active",
  }).select("+passwordHash");

  if (!user) {
    throw new AppError("User account not found.", 404);
  }

  const matches = await bcrypt.compare(data.currentPassword, user.passwordHash);

  if (!matches) {
    throw new AppError("Current password is incorrect.", 401);
  }

  user.passwordHash = await bcrypt.hash(
    data.newPassword,
    env.BCRYPT_SALT_ROUNDS,
  );

  await user.save();

  // Revoke all refresh sessions after a password change.
  await RefreshToken.updateMany(
    {
      userId,
      revokedAt: null,
    },
    {
      $set: { revokedAt: new Date() },
    },
  );

  return {
    message: "Password changed successfully. Please log in again.",
  };
};

export const getMySessions = async (userId) => {
  const sessions = await RefreshToken.find({
    userId,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  })
    .select("_id deviceName ipAddress userAgent lastUsedAt createdAt expiresAt")
    .sort({ lastUsedAt: -1 })
    .lean();

  return sessions;
};

export const logoutAllSessions = async (userId) => {
  const result = await RefreshToken.updateMany(
    {
      userId,
      revokedAt: null,
    },
    {
      $set: { revokedAt: new Date() },
    },
  );

  return {
    message: "All sessions have been logged out.",
    revokedSessions: result.modifiedCount,
  };
};

export const deleteMyAccount = async (userId, password) => {
  const user = await User.findOne({
    _id: userId,
    status: "active",
  }).select("+passwordHash");

  if (!user) {
    throw new AppError("User account not found.", 404);
  }

  const matches = await bcrypt.compare(password, user.passwordHash);

  if (!matches) {
    throw new AppError("Password is incorrect.", 401);
  }

  await RefreshToken.updateMany(
    {
      userId,
      revokedAt: null,
    },
    {
      $set: { revokedAt: new Date() },
    },
  );

  user.status = "deleted";
  user.profileImage = null;
  user.passwordHash = await bcrypt.hash(
    crypto.randomUUID(),
    env.BCRYPT_SALT_ROUNDS,
  );

  await user.save();

  return {
    message: "Account deactivated successfully.",
  };
};
