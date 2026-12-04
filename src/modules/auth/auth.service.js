import bcrypt from "bcrypt";

import User from "../users/user.model.js";
import EmailOtp from "./models/emailOtp.model.js";

import { env } from "../../config/environment.js";
import { AppError } from "../../utils/appError.js";

import {
  generateOtp,
  hashOtp,
  verifyOtpHash,
  getOtpExpiry,
} from "../../utils/otp.js";

import {
  sendVerificationEmail,
  sendPasswordResetEmail,
} from "../../services/email/email.service.js";

import {
  issueTokenPair,
  rotateRefreshToken,
  revokeRefreshToken,
  revokeAllUserSessions,
} from "../../services/token/token.service.js";

const VERIFICATION = "EMAIL_VERIFICATION";
const PASSWORD_RESET = "PASSWORD_RESET";

const getMetadata = (metadata = {}) => ({
  deviceName: metadata.deviceName || "Unknown device",
  ipAddress: metadata.ipAddress || null,
  userAgent: metadata.userAgent || null,
});

const sendOtp = async (user, purpose) => {
  const now = new Date();

  const latestOtp = await EmailOtp.findOne({
    userId: user._id,
    purpose,
  }).sort({ createdAt: -1 });

  if (latestOtp) {
    const elapsed = (now.getTime() - latestOtp.lastSentAt.getTime()) / 1000;

    if (elapsed < env.OTP_RESEND_COOLDOWN_SECONDS) {
      throw new AppError("Please wait before requesting another code.", 429);
    }
  }

  await EmailOtp.updateMany(
    {
      userId: user._id,
      purpose,
      consumedAt: null,
    },
    { $set: { consumedAt: now } },
  );

  const otp = generateOtp();

  const record = await EmailOtp.create({
    userId: user._id,
    email: user.email,
    purpose,
    otpHash: hashOtp(otp),
    attempts: 0,
    maxAttempts: env.OTP_MAX_ATTEMPTS,
    expiresAt: getOtpExpiry(),
    lastSentAt: now,
  });

  try {
    if (purpose === VERIFICATION) {
      await sendVerificationEmail({
        name: user.name,
        email: user.email,
        otp,
      });
    } else {
      await sendPasswordResetEmail({
        name: user.name,
        email: user.email,
        otp,
      });
    }
  } catch {
    await EmailOtp.updateOne(
      { _id: record._id, consumedAt: null },
      { $set: { consumedAt: new Date() } },
    );

    throw new AppError("Email could not be sent. Please try again later.", 503);
  }
};

const verifyOtp = async (user, otp, purpose) => {
  const record = await EmailOtp.findOne({
    userId: user._id,
    purpose,
    consumedAt: null,
    expiresAt: { $gt: new Date() },
  })
    .sort({ createdAt: -1 })
    .select("+otpHash");

  if (!record || record.attempts >= record.maxAttempts) {
    throw new AppError("Invalid or expired verification code.", 400);
  }

  const attempted = await EmailOtp.findOneAndUpdate(
    {
      _id: record._id,
      consumedAt: null,
      expiresAt: { $gt: new Date() },
      attempts: { $lt: record.maxAttempts },
    },
    { $inc: { attempts: 1 } },
    { new: true },
  ).select("+otpHash");

  if (!attempted || !verifyOtpHash(otp, attempted.otpHash)) {
    throw new AppError("Invalid or expired verification code.", 400);
  }

  const consumed = await EmailOtp.findOneAndUpdate(
    {
      _id: attempted._id,
      consumedAt: null,
      expiresAt: { $gt: new Date() },
    },
    { $set: { consumedAt: new Date() } },
    { new: true },
  );

  if (!consumed) {
    throw new AppError("Invalid or expired verification code.", 400);
  }

  return true;
};

// REGISTER
export const registerUser = async ({ name, email, password }) => {
  const existing = await User.findOne({ email });

  if (existing) {
    throw new AppError("An account with this email already exists.", 409);
  }

  const passwordHash = await bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);

  const user = await User.create({
    name,
    email,
    passwordHash,
    isEmailVerified: false,
    status: "pending",
  });

  await sendOtp(user, VERIFICATION);

  return {
    message: "Registration successful. Please verify your email.",
    email: user.email,
    expiresInMinutes: env.OTP_EXPIRY_MINUTES,
  };
};

// VERIFY EMAIL
export const verifyUserEmail = async ({ email, otp }) => {
  const user = await User.findOne({ email });

  if (!user || user.isEmailVerified || user.status !== "pending") {
    throw new AppError("Invalid or expired verification code.", 400);
  }

  await verifyOtp(user, otp, VERIFICATION);

  const updatedUser = await User.findOneAndUpdate(
    {
      _id: user._id,
      isEmailVerified: false,
      status: "pending",
    },
    {
      $set: {
        isEmailVerified: true,
        status: "active",
      },
    },
    { new: true },
  );

  if (!updatedUser) {
    throw new AppError("Account verification could not be completed.", 409);
  }

  return {
    message: "Email verified successfully. You can now log in.",
    user: {
      id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      isEmailVerified: updatedUser.isEmailVerified,
    },
  };
};

// RESEND VERIFICATION OTP
export const resendVerificationOtp = async ({ email }) => {
  const user = await User.findOne({ email });

  if (!user || user.isEmailVerified || user.status !== "pending") {
    return {
      message:
        "If your account requires verification, a new code will be sent.",
    };
  }

  await sendOtp(user, VERIFICATION);

  return {
    message: "A new verification code has been sent.",
    expiresInMinutes: env.OTP_EXPIRY_MINUTES,
  };
};

// LOGIN
export const loginUser = async ({ email, password }, metadata = {}) => {
  const user = await User.findOne({ email }).select("+passwordHash");

  if (!user) {
    throw new AppError("Invalid email or password.", 401);
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);

  if (!passwordMatches) {
    throw new AppError("Invalid email or password.", 401);
  }

  if (!user.isEmailVerified || user.status !== "active") {
    throw new AppError("Please verify your email before logging in.", 403);
  }

  const tokens = await issueTokenPair(user._id, getMetadata(metadata));

  user.lastLoginAt = new Date();
  await user.save();

  return {
    message: "Login successful.",
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      profileImage: user.profileImage,
      preferences: user.preferences,
    },
    ...tokens,
  };
};

// REFRESH TOKEN
export const refreshUserTokens = async (refreshToken, metadata = {}) => {
  const tokens = await rotateRefreshToken(refreshToken, getMetadata(metadata));

  return {
    message: "Tokens refreshed successfully.",
    ...tokens,
  };
};

// LOGOUT
export const logoutUser = async (refreshToken) => {
  await revokeRefreshToken(refreshToken);

  return { message: "Logged out successfully." };
};

// LOGOUT ALL DEVICES
export const logoutAllUserDevices = async (userId) => {
  await revokeAllUserSessions(userId);

  return { message: "All sessions have been logged out." };
};

// FORGOT PASSWORD
export const forgotUserPassword = async ({ email }) => {
  const genericMessage =
    "If an eligible account exists, a password reset code will be sent.";

  const user = await User.findOne({
    email,
    isEmailVerified: true,
    status: "active",
  });

  if (!user) {
    return { message: genericMessage };
  }

  await sendOtp(user, PASSWORD_RESET);

  return {
    message: genericMessage,
    expiresInMinutes: env.OTP_EXPIRY_MINUTES,
  };
};

// RESET PASSWORD
export const resetUserPassword = async ({ email, otp, password }) => {
  const user = await User.findOne({
    email,
    isEmailVerified: true,
    status: "active",
  });

  if (!user) {
    throw new AppError("Invalid or expired reset code.", 400);
  }

  await verifyOtp(user, otp, PASSWORD_RESET);

  user.passwordHash = await bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);

  await user.save();

  // Revoke every existing device session after password reset.
  await revokeAllUserSessions(user._id);

  return {
    message: "Password reset successfully. Please log in again.",
  };
};
