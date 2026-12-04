import {
  getFinancialSummary,
  getMonthlyFinancialReport,
  getCategoryBreakdown,
  getFinancialTrend,
} from "./analytics.service.js";

import {
  analyticsQuerySchema,
  monthlyAnalyticsQuerySchema,
  trendQuerySchema,
} from "./analytics.validation.js";

import { AppError } from "../../utils/appError.js";

const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

const validateQuery = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.query);

  if (!result.success) {
    return next(
      new AppError(
        result.error.issues.map((issue) => issue.message).join(", "),
        400,
      ),
    );
  }

  req.validatedQuery = result.data;
  next();
};

export const financialSummary = [
  validateQuery(analyticsQuerySchema),
  asyncHandler(async (req, res) => {
    const data = await getFinancialSummary(req.user.id, req.validatedQuery);

    res.status(200).json({ success: true, data });
  }),
];

export const monthlyReport = [
  validateQuery(monthlyAnalyticsQuerySchema),
  asyncHandler(async (req, res) => {
    const data = await getMonthlyFinancialReport(
      req.user.id,
      req.validatedQuery,
    );

    res.status(200).json({ success: true, data });
  }),
];

export const categoryBreakdown = [
  validateQuery(analyticsQuerySchema),
  asyncHandler(async (req, res) => {
    const data = await getCategoryBreakdown(req.user.id, req.validatedQuery);

    res.status(200).json({ success: true, data });
  }),
];

export const financialTrend = [
  validateQuery(trendQuerySchema),
  asyncHandler(async (req, res) => {
    const data = await getFinancialTrend(req.user.id, req.validatedQuery);

    res.status(200).json({ success: true, data });
  }),
];
