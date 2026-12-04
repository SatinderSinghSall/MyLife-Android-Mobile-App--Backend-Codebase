import { Router } from "express";
import { protect } from "../../middleware/auth.middleware.js";

import {
  listNotifications,
  unreadCount,
  markRead,
  markAllRead,
  removeNotification,
  clearReadNotifications,
} from "./notification.controller.js";

const router = Router();

router.use(protect);

// Keep specific routes before /:id routes.
router.get("/unread-count", unreadCount);
router.patch("/read-all", markAllRead);
router.delete("/read", clearReadNotifications);

router.get("/", listNotifications);
router.patch("/:id/read", ...markRead);
router.delete("/:id", ...removeNotification);

export default router;
