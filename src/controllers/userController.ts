import { Response } from 'express';
import { AuthRequest } from '../types';
import User from '../models/User';
import Product from '../models/Product';
import { Wishlist, Notification } from '../models/index';
import { notifyPriceDrop } from '../services/notificationService';
import { uploadImageBuffer } from '../services/cloudinaryService';
import { sendSuccess, sendError, getPaginationParams } from '../utils/response';
import logger from '../utils/logger';

// GET /api/user/wishlist
export const getWishlist = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query as Record<string, string>);

    const [items, total] = await Promise.all([
      Wishlist.find({ user: req.user?.userId })
        .populate('product')
        .sort({ addedAt: -1 })
        .skip(skip)
        .limit(limit),
      Wishlist.countDocuments({ user: req.user?.userId }),
    ]);

    // Check for price drops
    const itemsWithDropInfo = items.map((item) => {
      const product = item.product as unknown as { prices?: Array<{ price: number }> };
      const currentPrice = product?.prices?.[0]?.price || 0;
      const priceDropped = currentPrice < item.priceAtAdd;

      return {
        ...item.toObject(),
        currentPrice,
        priceDropped,
        savings: priceDropped ? item.priceAtAdd - currentPrice : 0,
      };
    });

    sendSuccess(res, { wishlist: itemsWithDropInfo }, 'Wishlist retrieved', 200, {
      page, limit, total, totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    logger.error(`Get wishlist error: ${error}`);
    sendError(res, 'Failed to get wishlist', 500, String(error));
  }
};

// POST /api/user/wishlist
export const addToWishlist = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { productId, targetPrice, notifyOnDrop = true } = req.body;

    if (!productId) {
      sendError(res, 'Product ID is required', 400);
      return;
    }

    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      sendError(res, 'Product not found', 404);
      return;
    }

    const cheapestPrice = Math.min(...product.prices.map((p) => p.price));

    const existing = await Wishlist.findOne({ user: req.user?.userId, product: productId });
    if (existing) {
      sendError(res, 'Product already in wishlist', 409);
      return;
    }

    const wishlistItem = await Wishlist.create({
      user: req.user?.userId,
      product: productId,
      priceAtAdd: cheapestPrice,
      targetPrice: targetPrice || null,
      notifyOnDrop,
    });

    sendSuccess(res, { wishlistItem }, 'Added to wishlist', 201);
  } catch (error) {
    logger.error(`Add to wishlist error: ${error}`);
    sendError(res, 'Failed to add to wishlist', 500, String(error));
  }
};

// DELETE /api/user/wishlist/:productId
export const removeFromWishlist = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const result = await Wishlist.findOneAndDelete({
      user: req.user?.userId,
      product: req.params.productId,
    });

    if (!result) {
      sendError(res, 'Item not found in wishlist', 404);
      return;
    }

    sendSuccess(res, null, 'Removed from wishlist');
  } catch (error) {
    logger.error(`Remove from wishlist error: ${error}`);
    sendError(res, 'Failed to remove from wishlist', 500, String(error));
  }
};

// GET /api/user/notifications
export const getNotifications = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query as Record<string, string>);
    const { unreadOnly } = req.query;

    const filter: Record<string, unknown> = { user: req.user?.userId };
    if (unreadOnly === 'true') filter.read = false;

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Notification.countDocuments(filter),
      Notification.countDocuments({ user: req.user?.userId, read: false }),
    ]);

    sendSuccess(res, { notifications, unreadCount }, 'Notifications retrieved', 200, {
      page, limit, total, totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    logger.error(`Get notifications error: ${error}`);
    sendError(res, 'Failed to get notifications', 500, String(error));
  }
};

// PUT /api/user/notifications/:id/read
export const markNotificationRead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user?.userId },
      { read: true },
      { new: true }
    );

    if (!notification) {
      sendError(res, 'Notification not found', 404);
      return;
    }

    sendSuccess(res, { notification }, 'Notification marked as read');
  } catch (error) {
    logger.error(`Mark notification read error: ${error}`);
    sendError(res, 'Failed to mark notification', 500, String(error));
  }
};

// PUT /api/user/notifications/read-all
export const markAllNotificationsRead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await Notification.updateMany(
      { user: req.user?.userId, read: false },
      { read: true }
    );

    sendSuccess(res, null, 'All notifications marked as read');
  } catch (error) {
    logger.error(`Mark all notifications read error: ${error}`);
    sendError(res, 'Failed to mark notifications', 500, String(error));
  }
};

// PUT /api/user/avatar
export const updateAvatar = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.file) {
      sendError(res, 'Image file is required', 400);
      return;
    }

    const uploadResult = await uploadImageBuffer(req.file.buffer, 'stylescan/avatars');

    const user = await User.findByIdAndUpdate(
      req.user?.userId,
      { avatar: uploadResult.url },
      { new: true }
    );

    if (!user) {
      sendError(res, 'User not found', 404);
      return;
    }

    sendSuccess(res, { avatar: uploadResult.url }, 'Avatar updated');
  } catch (error) {
    logger.error(`Update avatar error: ${error}`);
    sendError(res, 'Failed to update avatar', 500, String(error));
  }
};

// GET /api/user/style-profile
export const getStyleProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.user?.userId);
    if (!user) {
      sendError(res, 'User not found', 404);
      return;
    }

    sendSuccess(res, {
      stylePreferences: user.stylePreferences,
      budgetRange: user.budgetRange,
      savedLooksCount: user.savedLooks.length,
      wishlistCount: user.wishlist.length,
    }, 'Style profile retrieved');
  } catch (error) {
    logger.error(`Get style profile error: ${error}`);
    sendError(res, 'Failed to get style profile', 500, String(error));
  }
};
