import { Router } from "express";

import { protect } from "../../middleware/auth.middleware.js";
import { documentUploadMiddleware } from "./document.upload.js";

import {
  upload,
  list,
  details,
  download,
  update,
  remove,
} from "./document.controller.js";

const router = Router();

router.use(protect);

router.post("/upload", documentUploadMiddleware, upload);
router.get("/", list);
router.get("/:id/download", ...download);
router.get("/:id", ...details);
router.patch("/:id", ...update);
router.delete("/:id", ...remove);

export default router;
