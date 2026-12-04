import {
  registerUser,
  verifyUserEmail,
  resendVerificationOtp,
  loginUser,
  refreshUserTokens,
  logoutUser,
  logoutAllUserDevices,
  forgotUserPassword,
  resetUserPassword,
} from "./auth.service.js";

const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

const getRequestMetadata = (req) => ({
  ipAddress: req.ip,
  userAgent: req.get("user-agent"),
  deviceName: req.get("x-device-name") || "Unknown device",
});

const respond = (res, result, statusCode = 200) =>
  res.status(statusCode).json({
    success: true,
    ...result,
  });

export const register = asyncHandler(async (req, res) => {
  respond(res, await registerUser(req.body), 201);
});

export const verifyEmail = asyncHandler(async (req, res) => {
  respond(res, await verifyUserEmail(req.body));
});

export const resendOtp = asyncHandler(async (req, res) => {
  respond(res, await resendVerificationOtp(req.body));
});

export const login = asyncHandler(async (req, res) => {
  respond(res, await loginUser(req.body, getRequestMetadata(req)));
});

export const refresh = asyncHandler(async (req, res) => {
  respond(
    res,
    await refreshUserTokens(req.body.refreshToken, getRequestMetadata(req)),
  );
});

export const logout = asyncHandler(async (req, res) => {
  respond(res, await logoutUser(req.body.refreshToken));
});

export const logoutAll = asyncHandler(async (req, res) => {
  respond(res, await logoutAllUserDevices(req.user.id));
});

export const forgotPassword = asyncHandler(async (req, res) => {
  respond(res, await forgotUserPassword(req.body));
});

export const resetPassword = asyncHandler(async (req, res) => {
  respond(res, await resetUserPassword(req.body));
});
