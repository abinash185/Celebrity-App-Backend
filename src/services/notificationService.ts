import { Notification } from '../models/index';
import { NotificationType } from '../types';
import logger from '../utils/logger';

export const createNotification = async (
  userId: string,
  type: NotificationType,
  title: string,
  message: string,
  data?: Record<string, unknown>
): Promise<void> => {
  try {
    await Notification.create({ user: userId, type, title, message, data });
    logger.info(`Notification created for user ${userId}: ${type}`);
  } catch (error) {
    logger.error(`Failed to create notification: ${error}`);
  }
};

export const notifyPriceDrop = async (
  userId: string,
  productName: string,
  oldPrice: number,
  newPrice: number,
  productId: string
): Promise<void> => {
  const saved = oldPrice - newPrice;
  await createNotification(
    userId,
    'price_drop',
    '🎉 Price Drop Alert!',
    `${productName} dropped from ₹${oldPrice.toLocaleString('en-IN')} to ₹${newPrice.toLocaleString('en-IN')}. Save ₹${saved.toLocaleString('en-IN')}!`,
    { productId, oldPrice, newPrice }
  );
};

export const notifyTrending = async (
  userId: string,
  lookTitle: string,
  lookId: string
): Promise<void> => {
  await createNotification(
    userId,
    'trending',
    '🔥 Trending Now',
    `${lookTitle} is going viral! Find similar items now.`,
    { lookId }
  );
};
