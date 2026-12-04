import jwt from "jsonwebtoken";

import { env } from "../config/environment.js";
import { AppError } from "../utils/appError.js";
import User from "../modules/users/user.model.js";

export const protect = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      throw new AppError("Authentication required.", 401);
    }

    const accessToken = authorization.split(" ")[1];

    let decoded;

    try {
      decoded = jwt.verify(accessToken, env.JWT_ACCESS_SECRET);
    } catch {
      throw new AppError("Invalid or expired access token.", 401);
    }

    if (
      typeof decoded === "string" ||
      decoded.tokenType !== "access" ||
      !decoded.sub
    ) {
      throw new AppError("Invalid access token.", 401);
    }

    const user = await User.findById(decoded.sub).select(
      "_id name email status isEmailVerified",
    );

    if (!user || user.status !== "active" || !user.isEmailVerified) {
      throw new AppError("Account is unavailable.", 401);
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      familyId: decoded.familyId,
    };

    next();
  } catch (error) {
    next(error);
  }
};
