import crypto from "node:crypto";
import { env } from "../config/environment.js";

export const generateOtp = () => {
  const minimum = 10 ** (env.OTP_LENGTH - 1);
  const maximum = 10 ** env.OTP_LENGTH;

  return crypto.randomInt(minimum, maximum).toString();
};

export const hashOtp = (otp) => {
  return crypto.createHmac("sha256", env.OTP_PEPPER).update(otp).digest("hex");
};

export const verifyOtpHash = (otp, storedHash) => {
  const suppliedHash = Buffer.from(hashOtp(otp), "hex");

  const existingHash = Buffer.from(storedHash, "hex");

  if (suppliedHash.length !== existingHash.length) {
    return false;
  }

  return crypto.timingSafeEqual(suppliedHash, existingHash);
};

export const getOtpExpiry = () => {
  return new Date(Date.now() + env.OTP_EXPIRY_MINUTES * 60 * 1000);
};
