import path from "node:path";

import Document from "./document.model.js";
import { AppError } from "../../utils/appError.js";

import {
  saveFile,
  getFilePath,
  deleteFile,
} from "../../services/storage/local.storage.js";

export const uploadDocument = async (userId, file, metadata) => {
  const extension = file.detectedExtension;

  const storageKey = await saveFile(file.buffer, extension);

  try {
    return await Document.create({
      userId,
      originalName: path.basename(file.originalname).slice(0, 255),
      storageKey,
      mimeType: file.detectedMime,
      sizeBytes: file.size,
      category: metadata.category || "General",
      description: metadata.description || "",
    });
  } catch (error) {
    await deleteFile(storageKey).catch(() => {});
    throw error;
  }
};

export const listDocuments = async (userId, query) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 20),
  );

  const filter = { userId };

  if (typeof query.category === "string" && query.category.trim()) {
    filter.category = query.category.trim();
  }

  const [documents, total] = await Promise.all([
    Document.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    Document.countDocuments(filter),
  ]);

  return {
    documents,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getDocument = async (userId, documentId) => {
  const document = await Document.findOne({
    _id: documentId,
    userId,
  }).lean();

  if (!document) {
    throw new AppError("Document not found.", 404);
  }

  return document;
};

export const getDocumentForDownload = async (userId, documentId) => {
  const document = await Document.findOne({
    _id: documentId,
    userId,
  })
    .select("+storageKey")
    .lean();

  if (!document) {
    throw new AppError("Document not found.", 404);
  }

  return {
    document,
    filePath: getFilePath(document.storageKey),
  };
};

export const updateDocument = async (userId, documentId, metadata) => {
  if (Object.keys(metadata).length === 0) {
    throw new AppError("Provide metadata to update.", 400);
  }

  const document = await Document.findOneAndUpdate(
    {
      _id: documentId,
      userId,
    },
    {
      $set: metadata,
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!document) {
    throw new AppError("Document not found.", 404);
  }

  return document;
};

export const deleteDocument = async (userId, documentId) => {
  const document = await Document.findOne({
    _id: documentId,
    userId,
  }).select("+storageKey");

  if (!document) {
    throw new AppError("Document not found.", 404);
  }

  await deleteFile(document.storageKey);
  await document.deleteOne();

  return true;
};
