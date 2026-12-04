import Notification from "./notification.model.js";
import { AppError } from "../../utils/appError.js";

export const getNotifications = async (userId, query = {}) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));

  const filter = { userId };

  if (query.read === "true") filter.isRead = true;
  if (query.read === "false") filter.isRead = false;

  if (query.type) filter.type = query.type;

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    Notification.countDocuments(filter),

    Notification.countDocuments({
      userId,
      isRead: false,
    }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getUnreadCount = async (userId) => {
  return Notification.countDocuments({
    userId,
    isRead: false,
  });
};

export const markNotificationRead = async (userId, notificationId) => {
  const notification = await Notification.findOneAndUpdate(
    {
      _id: notificationId,
      userId,
    },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!notification) {
    throw new AppError("Notification not found.", 404);
  }

  return notification;
};

export const markAllNotificationsRead = async (userId) => {
  const result = await Notification.updateMany(
    {
      userId,
      isRead: false,
    },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    },
  );

  return {
    modifiedCount: result.modifiedCount,
  };
};

export const deleteNotification = async (userId, notificationId) => {
  const notification = await Notification.findOneAndDelete({
    _id: notificationId,
    userId,
  });

  if (!notification) {
    throw new AppError("Notification not found.", 404);
  }

  return true;
};

export const deleteAllReadNotifications = async (userId) => {
  const result = await Notification.deleteMany({
    userId,
    isRead: true,
  });

  return {
    deletedCount: result.deletedCount,
  };
};
