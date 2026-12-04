import { getDashboard } from "./dashboard.service.js";
import { dashboardQuerySchema } from "./dashboard.validation.js";
import { AppError } from "../../utils/appError.js";

export const dashboard = async (req, res, next) => {
  try {
    const validation = dashboardQuerySchema.safeParse(req.query);

    if (!validation.success) {
      throw new AppError(
        validation.error.issues.map((issue) => issue.message).join(", "),
        400,
      );
    }

    const data = await getDashboard(req.user.id, validation.data);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};
