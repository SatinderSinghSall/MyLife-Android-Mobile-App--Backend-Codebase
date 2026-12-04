import crypto from "node:crypto";
import jwt from "jsonwebtoken";

import { env } from "../../config/environment.js";
import RefreshToken from "../../modules/auth/models/refreshToken.model.js";
import { AppError } from "../../utils/appError.js";

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

const expiryDate = (duration) => {
  const match = duration.match(/^(\d+)(s|m|h|d)$/);

  if (!match) {
    throw new Error("Invalid JWT expiry configuration.");
  }

  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  return new Date(Date.now() + Number(match[1]) * multipliers[match[2]]);
};

const createPair = (userId, familyId) => {
  const accessToken = jwt.sign(
    { tokenType: "access", familyId },
    env.JWT_ACCESS_SECRET,
    {
      subject: userId.toString(),
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      jwtid: crypto.randomUUID(),
    },
  );

  const refreshToken = jwt.sign(
    { tokenType: "refresh", familyId },
    env.JWT_REFRESH_SECRET,
    {
      subject: userId.toString(),
      expiresIn: env.JWT_REFRESH_EXPIRES_IN,
      jwtid: crypto.randomUUID(),
    },
  );

  return {
    accessToken,
    refreshToken,
    tokenHash: hashToken(refreshToken),
    expiresAt: expiryDate(env.JWT_REFRESH_EXPIRES_IN),
  };
};

const saveSession = async ({
  userId,
  familyId,
  tokenHash,
  expiresAt,
  deviceName,
  ipAddress,
  userAgent,
}) => {
  await RefreshToken.create({
    userId,
    familyId,
    tokenHash,
    expiresAt,
    deviceName: deviceName || "Unknown device",
    ipAddress: ipAddress || null,
    userAgent: userAgent || null,
  });
};

const responseTokens = (tokens) => ({
  accessToken: tokens.accessToken,
  refreshToken: tokens.refreshToken,
  tokenType: "Bearer",
  expiresIn: env.JWT_ACCESS_EXPIRES_IN,
});

export const issueTokenPair = async (userId, metadata = {}) => {
  const familyId = crypto.randomUUID();
  const tokens = createPair(userId, familyId);

  await saveSession({
    userId,
    familyId,
    tokenHash: tokens.tokenHash,
    expiresAt: tokens.expiresAt,
    ...metadata,
  });

  return responseTokens(tokens);
};

export const rotateRefreshToken = async (rawRefreshToken, metadata = {}) => {
  let decoded;

  try {
    decoded = jwt.verify(rawRefreshToken, env.JWT_REFRESH_SECRET);
  } catch {
    throw new AppError("Invalid or expired refresh token.", 401);
  }

  if (
    typeof decoded === "string" ||
    decoded.tokenType !== "refresh" ||
    !decoded.sub ||
    !decoded.familyId
  ) {
    throw new AppError("Invalid refresh token.", 401);
  }

  const oldHash = hashToken(rawRefreshToken);

  const oldSession = await RefreshToken.findOne({
    tokenHash: oldHash,
  }).select("+tokenHash");

  if (!oldSession) {
    throw new AppError("Invalid refresh token.", 401);
  }

  if (oldSession.revokedAt) {
    await RefreshToken.updateMany(
      { familyId: oldSession.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );

    throw new AppError(
      "Refresh token reuse detected. Please log in again.",
      401,
    );
  }

  if (oldSession.expiresAt <= new Date()) {
    throw new AppError("Refresh token expired.", 401);
  }

  const newTokens = createPair(decoded.sub, oldSession.familyId);

  const revoked = await RefreshToken.findOneAndUpdate(
    {
      _id: oldSession._id,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        revokedAt: new Date(),
        replacedByTokenHash: newTokens.tokenHash,
        lastUsedAt: new Date(),
      },
    },
    { new: true },
  );

  if (!revoked) {
    throw new AppError("Refresh token has already been used.", 401);
  }

  try {
    await saveSession({
      userId: decoded.sub,
      familyId: oldSession.familyId,
      tokenHash: newTokens.tokenHash,
      expiresAt: newTokens.expiresAt,
      ...metadata,
    });
  } catch (error) {
    await RefreshToken.updateMany(
      { familyId: oldSession.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );

    throw error;
  }

  return responseTokens(newTokens);
};

export const revokeRefreshToken = async (rawRefreshToken) => {
  if (!rawRefreshToken) return;

  await RefreshToken.updateOne(
    {
      tokenHash: hashToken(rawRefreshToken),
      revokedAt: null,
    },
    { $set: { revokedAt: new Date() } },
  );
};

export const revokeAllUserSessions = async (userId) => {
  await RefreshToken.updateMany(
    { userId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
};
