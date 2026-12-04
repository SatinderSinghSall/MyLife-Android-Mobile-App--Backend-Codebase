import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
  register,
  verifyEmail,
  resendOtp,
  login,
  refresh,
  logout,
  logoutAll,
  forgotPassword,
  resetPassword,
} from "./auth.controller.js";

import {
  registerSchema,
  verifyEmailSchema,
  resendOtpSchema,
  loginSchema,
  refreshTokenSchema,
  logoutSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "./auth.validation.js";

import { protect } from "../../middleware/auth.middleware.js";
import { AppError } from "../../utils/appError.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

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

router.post("/register", authLimiter, validateBody(registerSchema), register);

router.post(
  "/verify-email",
  authLimiter,
  validateBody(verifyEmailSchema),
  verifyEmail,
);

router.post(
  "/resend-otp",
  authLimiter,
  validateBody(resendOtpSchema),
  resendOtp,
);

router.post("/login", authLimiter, validateBody(loginSchema), login);

router.post("/refresh", authLimiter, validateBody(refreshTokenSchema), refresh);

router.post("/logout", validateBody(logoutSchema), logout);

router.post("/logout-all", protect, logoutAll);

router.post(
  "/forgot-password",
  authLimiter,
  validateBody(forgotPasswordSchema),
  forgotPassword,
);

router.post(
  "/reset-password",
  authLimiter,
  validateBody(resetPasswordSchema),
  resetPassword,
);

export default router;
