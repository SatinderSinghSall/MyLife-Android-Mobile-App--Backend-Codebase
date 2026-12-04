import { Router } from "express";
import mongoose from "mongoose";

import { AppError } from "./appError.js";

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

const validateId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return next(new AppError("Invalid record ID.", 400));
  }

  next();
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const createCrudRouter = ({
  model,
  createSchema,
  updateSchema,
  searchFields = [],
  filterFields = [],
  sortFields = ["createdAt", "updatedAt"],
  defaultSort = "-createdAt",
  dateField = null,
}) => {
  const router = Router();

  // CREATE
  router.post(
    "/",
    validateBody(createSchema),
    asyncHandler(async (req, res) => {
      const record = await model.create({
        ...req.body,
        userId: req.user.id,
      });

      res.status(201).json({
        success: true,
        message: "Record created successfully.",
        data: record,
      });
    }),
  );

  // LIST WITH SEARCH, FILTER, SORT AND PAGINATION
  router.get(
    "/",
    asyncHandler(async (req, res) => {
      const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
      const limit = Math.min(
        100,
        Math.max(1, Number.parseInt(req.query.limit, 10) || 20),
      );

      const filter = {
        userId: req.user.id,
      };

      for (const field of filterFields) {
        const value = req.query[field];

        if (typeof value === "string" && value.length > 0) {
          filter[field] = value;
        }
      }

      if (req.query.search && searchFields.length) {
        const regex = new RegExp(
          escapeRegex(String(req.query.search).slice(0, 100)),
          "i",
        );

        filter.$or = searchFields.map((field) => ({
          [field]: regex,
        }));
      }

      if (dateField) {
        if (req.query.from || req.query.to) {
          filter[dateField] = {};

          if (req.query.from) {
            const from = new Date(req.query.from);

            if (Number.isNaN(from.getTime())) {
              throw new AppError("Invalid from date.", 400);
            }

            filter[dateField].$gte = from;
          }

          if (req.query.to) {
            const to = new Date(req.query.to);

            if (Number.isNaN(to.getTime())) {
              throw new AppError("Invalid to date.", 400);
            }

            filter[dateField].$lte = to;
          }
        }
      }

      const requestedSort = String(req.query.sort || defaultSort);
      const sortField = requestedSort.replace(/^-/, "");

      if (!sortFields.includes(sortField)) {
        throw new AppError("Unsupported sort field.", 400);
      }

      const sort = {
        [sortField]: requestedSort.startsWith("-") ? -1 : 1,
      };

      const [records, total] = await Promise.all([
        model
          .find(filter)
          .sort(sort)
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),

        model.countDocuments(filter),
      ]);

      res.status(200).json({
        success: true,
        data: records,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasNextPage: page * limit < total,
          hasPreviousPage: page > 1,
        },
      });
    }),
  );

  // GET ONE
  router.get(
    "/:id",
    validateId,
    asyncHandler(async (req, res) => {
      const record = await model
        .findOne({
          _id: req.params.id,
          userId: req.user.id,
        })
        .lean();

      if (!record) {
        throw new AppError("Record not found.", 404);
      }

      res.status(200).json({
        success: true,
        data: record,
      });
    }),
  );

  // UPDATE
  router.patch(
    "/:id",
    validateId,
    validateBody(updateSchema),
    asyncHandler(async (req, res) => {
      if (Object.keys(req.body).length === 0) {
        throw new AppError("Provide at least one field to update.", 400);
      }

      const record = await model.findOneAndUpdate(
        {
          _id: req.params.id,
          userId: req.user.id,
        },
        {
          $set: req.body,
        },
        {
          new: true,
          runValidators: true,
        },
      );

      if (!record) {
        throw new AppError("Record not found.", 404);
      }

      res.status(200).json({
        success: true,
        message: "Record updated successfully.",
        data: record,
      });
    }),
  );

  // DELETE
  router.delete(
    "/:id",
    validateId,
    asyncHandler(async (req, res) => {
      const record = await model.findOneAndDelete({
        _id: req.params.id,
        userId: req.user.id,
      });

      if (!record) {
        throw new AppError("Record not found.", 404);
      }

      res.status(200).json({
        success: true,
        message: "Record deleted successfully.",
      });
    }),
  );

  return router;
};
