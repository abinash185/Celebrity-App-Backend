import { Router } from 'express';
import {
  getTrendingLooks,
  getLookById,
  createLook,
  toggleLike,
  toggleSave,
  searchLooks,
} from '../controllers/looksController';
import { protect, restrictTo, optionalAuth } from '../middleware/auth';
import { uploadSingle } from '../middleware/upload';

const router = Router();

// Public routes
router.get('/trending', optionalAuth, getTrendingLooks);
router.get('/search', optionalAuth, searchLooks);
router.get('/:id', optionalAuth, getLookById);

// Protected routes
router.post('/', protect, restrictTo('influencer', 'admin'), uploadSingle, createLook);
router.post('/:id/like', protect, toggleLike);
router.post('/:id/save', protect, toggleSave);

export default router;
