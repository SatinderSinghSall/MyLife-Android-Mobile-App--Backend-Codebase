import mongoose from "mongoose";
import path from "node:path";

import { AppError } from "../../utils/appError.js";

import {
  uploadDocument,
  listDocuments,
  getDocument,
  getDocumentForDownload,
  updateDocument,
  deleteDocument,
} from "./document.service.js";

import { documentMetadataSchema } from "./document.validation.js";

const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

const validateId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return next(new AppError("Invalid document ID.", 400));
  }

  next();
};

const validateMetadata = (req, res, next) => {
  const result = documentMetadataSchema.safeParse(req.body);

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

export const upload = asyncHandler(async (req, res) => {
  const document = await uploadDocument(req.user.id, req.file, req.body);

  res.status(201).json({
    success: true,
    message: "Document uploaded successfully.",
    data: document,
  });
});

export const list = asyncHandler(async (req, res) => {
  const result = await listDocuments(req.user.id, req.query);

  res.status(200).json({
    success: true,
    ...result,
  });
});

export const details = [
  validateId,
  asyncHandler(async (req, res) => {
    const document = await getDocument(req.user.id, req.params.id);

    res.status(200).json({
      success: true,
      data: document,
    });
  }),
];

export const download = [
  validateId,
  asyncHandler(async (req, res) => {
    const { document, filePath } = await getDocumentForDownload(
      req.user.id,
      req.params.id,
    );

    res.download(filePath, path.basename(document.originalName), (error) => {
      if (error && !res.headersSent) {
        res.status(500).end();
      }
    });
  }),
];

export const update = [
  validateId,
  validateMetadata,
  asyncHandler(async (req, res) => {
    const document = await updateDocument(req.user.id, req.params.id, req.body);

    res.status(200).json({
      success: true,
      message: "Document metadata updated.",
      data: document,
    });
  }),
];

export const remove = [
  validateId,
  asyncHandler(async (req, res) => {
    await deleteDocument(req.user.id, req.params.id);

    res.status(200).json({
      success: true,
      message: "Document deleted successfully.",
    });
  }),
];
