import multer from "multer";
import { fileTypeFromBuffer } from "file-type";
import yauzl from "yauzl";

import { AppError } from "../../utils/appError.js";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const allowedTypes = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
  },
}).single("file");

const inspectOfficeFile = (buffer) =>
  new Promise((resolve, reject) => {
    yauzl.fromBuffer(buffer, { lazyEntries: true }, (error, zipFile) => {
      if (error) return reject(error);

      let hasContentTypes = false;
      let hasExpectedDocument = false;
      let entryCount = 0;

      zipFile.on("error", reject);

      zipFile.on("entry", (entry) => {
        entryCount += 1;

        if (entryCount > 5000) {
          zipFile.close();
          return reject(new Error("Too many archive entries."));
        }

        if (entry.fileName === "[Content_Types].xml") {
          hasContentTypes = true;
        }

        if (
          entry.fileName === "word/document.xml" ||
          entry.fileName === "xl/workbook.xml"
        ) {
          hasExpectedDocument = true;
        }

        zipFile.readEntry();
      });

      zipFile.on("end", () => {
        resolve(hasContentTypes && hasExpectedDocument);
      });

      zipFile.readEntry();
    });
  });

export const documentUploadMiddleware = (req, res, next) => {
  upload(req, res, async (error) => {
    try {
      if (error instanceof multer.MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
          throw new AppError("Maximum file size is 10 MB.", 413);
        }

        throw new AppError(error.message, 400);
      }

      if (error) throw error;

      if (!req.file) {
        throw new AppError("Please select a file to upload.", 400);
      }

      const detected = await fileTypeFromBuffer(req.file.buffer);

      if (detected && allowedTypes[detected.mime]) {
        req.file.detectedExtension = allowedTypes[detected.mime];
        req.file.detectedMime = detected.mime;
        return next();
      }

      if (detected?.mime === "application/zip") {
        const isValidOfficeFile = await inspectOfficeFile(req.file.buffer);

        if (!isValidOfficeFile) {
          throw new AppError("Unsupported or invalid document file.", 415);
        }

        const isWord = req.file.originalname.toLowerCase().endsWith(".docx");

        const isExcel = req.file.originalname.toLowerCase().endsWith(".xlsx");

        if (!isWord && !isExcel) {
          throw new AppError("Unsupported document extension.", 415);
        }

        req.file.detectedExtension = isWord ? "docx" : "xlsx";
        req.file.detectedMime = isWord
          ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

        return next();
      }

      throw new AppError("Unsupported or invalid document file.", 415);
    } catch (validationError) {
      next(validationError);
    }
  });
};
