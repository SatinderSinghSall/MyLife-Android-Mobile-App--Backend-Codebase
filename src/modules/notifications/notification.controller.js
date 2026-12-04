import mongoose from "mongoose";
import { AppError } from "../../utils/appError.js";

import {
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  deleteAllReadNotifications,
} from "./notification.service.js";

const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

const validateId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return next(new AppError("Invalid notification ID.", 400));
  }

  next();
};

export const listNotifications = asyncHandler(async (req, res) => {
  const result = await getNotifications(req.user.id, req.query);

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const unreadCount = asyncHandler(async (req, res) => {
  const count = await getUnreadCount(req.user.id);

  res.status(200).json({
    success: true,
    data: { unreadCount: count },
  });
});

export const markRead = [
  validateId,
  asyncHandler(async (req, res) => {
    const notification = await markNotificationRead(req.user.id, req.params.id);

    res.status(200).json({
      success: true,
      message: "Notification marked as read.",
      data: notification,
    });
  }),
];

export const markAllRead = asyncHandler(async (req, res) => {
  const result = await markAllNotificationsRead(req.user.id);

  res.status(200).json({
    success: true,
    message: "Notifications marked as read.",
    data: result,
  });
});

export const removeNotification = [
  validateId,
  asyncHandler(async (req, res) => {
    await deleteNotification(req.user.id, req.params.id);

    res.status(200).json({
      success: true,
      message: "Notification deleted.",
    });
  }),
];

export const clearReadNotifications = asyncHandler(async (req, res) => {
  const result = await deleteAllReadNotifications(req.user.id);

  res.status(200).json({
    success: true,
    message: "Read notifications deleted.",
    data: result,
  });
});
