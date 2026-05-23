import { Request, Response } from 'express';
import Look from '../models/Look';
import { AuthRequest } from '../types';
import { uploadImageBuffer } from '../services/cloudinaryService';
import { sendSuccess, sendError, sendCreated, getPaginationParams } from '../utils/response';
import logger from '../utils/logger';

// GET /api/looks/trending
export const getTrendingLooks = async (req: Request, res: Response): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query as Record<string, string>);
    const { category } = req.query;

    const filter: Record<string, unknown> = { isActive: true };
    if (category && category !== 'all') {
      filter.category = category;
    }

    const [looks, total] = await Promise.all([
      Look.find(filter)
        .sort({ isTrending: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('postedBy', 'name avatar role')
        .lean(),
      Look.countDocuments(filter),
    ]);

    sendSuccess(res, { looks }, 'Trending looks retrieved', 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    logger.error(`Get trending looks error: ${error}`);
    sendError(res, 'Failed to get trending looks', 500, String(error));
  }
};

// GET /api/looks/:id
export const getLookById = async (req: Request, res: Response): Promise<void> => {
  try {
    const look = await Look.findById(req.params.id)
      .populate('postedBy', 'name avatar role')
      .populate('products');

    if (!look || !look.isActive) {
      sendError(res, 'Look not found', 404);
      return;
    }

    // Increment view count
    look.views += 1;
    await look.save({ validateBeforeSave: false });

    sendSuccess(res, { look }, 'Look retrieved');
  } catch (error) {
    logger.error(`Get look by ID error: ${error}`);
    sendError(res, 'Failed to get look', 500, String(error));
  }
};

// POST /api/looks — Create a new look (influencer/admin)
export const createLook = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.file) {
      sendError(res, 'Image is required', 400);
      return;
    }

    const { title, celebrity, occasion, tags, category } = req.body;

    if (!title || !occasion) {
      sendError(res, 'Title and occasion are required', 400);
      return;
    }

    // Upload image
    const uploadResult = await uploadImageBuffer(req.file.buffer, 'stylescan/looks');

    const look = await Look.create({
      title,
      celebrity,
      occasion,
      tags: tags ? JSON.parse(tags) : [],
      category: category || 'general',
      imageUrl: uploadResult.url,
      imagePublicId: uploadResult.publicId,
      postedBy: req.user?.userId,
    });

    logger.info(`New look created: ${look._id} by ${req.user?.userId}`);
    sendCreated(res, { look }, 'Look created successfully');
  } catch (error) {
    logger.error(`Create look error: ${error}`);
    sendError(res, 'Failed to create look', 500, String(error));
  }
};

// POST /api/looks/:id/like
export const toggleLike = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const look = await Look.findById(req.params.id);
    if (!look || !look.isActive) {
      sendError(res, 'Look not found', 404);
      return;
    }

    const userId = req.user!.userId;
    const userObjectId = look.likes.find((id) => id.toString() === userId);

    let action: string;
    if (userObjectId) {
      look.likes = look.likes.filter((id) => id.toString() !== userId);
      action = 'unliked';
    } else {
      look.likes.push(require('mongoose').Types.ObjectId.createFromHexString(userId));
      action = 'liked';
    }

    await look.save({ validateBeforeSave: false });

    sendSuccess(res, {
      liked: action === 'liked',
      likeCount: look.likes.length,
    }, `Look ${action}`);
  } catch (error) {
    logger.error(`Toggle like error: ${error}`);
    sendError(res, 'Failed to update like', 500, String(error));
  }
};

// POST /api/looks/:id/save
export const toggleSave = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const look = await Look.findById(req.params.id);
    if (!look || !look.isActive) {
      sendError(res, 'Look not found', 404);
      return;
    }

    const userId = req.user!.userId;
    const isSaved = look.saves.some((id) => id.toString() === userId);

    if (isSaved) {
      look.saves = look.saves.filter((id) => id.toString() !== userId);
    } else {
      look.saves.push(require('mongoose').Types.ObjectId.createFromHexString(userId));
    }

    await look.save({ validateBeforeSave: false });

    sendSuccess(res, {
      saved: !isSaved,
      saveCount: look.saves.length,
    }, isSaved ? 'Look removed from saved' : 'Look saved');
  } catch (error) {
    logger.error(`Toggle save error: ${error}`);
    sendError(res, 'Failed to update save', 500, String(error));
  }
};

// GET /api/looks/search
export const searchLooks = async (req: Request, res: Response): Promise<void> => {
  try {
    const { q, category } = req.query;
    const { page, limit, skip } = getPaginationParams(req.query as Record<string, string>);

    if (!q) {
      sendError(res, 'Search query is required', 400);
      return;
    }

    const filter: Record<string, unknown> = {
      isActive: true,
      $or: [
        { title: { $regex: q, $options: 'i' } },
        { celebrity: { $regex: q, $options: 'i' } },
        { tags: { $in: [new RegExp(q as string, 'i')] } },
        { occasion: { $regex: q, $options: 'i' } },
      ],
    };

    if (category && category !== 'all') {
      filter.category = category;
    }

    const [looks, total] = await Promise.all([
      Look.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Look.countDocuments(filter),
    ]);

    sendSuccess(res, { looks, query: q }, 'Search results retrieved', 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    logger.error(`Search looks error: ${error}`);
    sendError(res, 'Search failed', 500, String(error));
  }
};
