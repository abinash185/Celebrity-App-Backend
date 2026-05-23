import { Router } from 'express';
import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  updateAvatar,
  getStyleProfile,
} from '../controllers/userController';
import { protect } from '../middleware/auth';
import { uploadSingle } from '../middleware/upload';

const router = Router();

// All user routes require auth
router.use(protect);

// Style profile
router.get('/style-profile', getStyleProfile);

// Wishlist
router.get('/wishlist', getWishlist);
router.post('/wishlist', addToWishlist);
router.delete('/wishlist/:productId', removeFromWishlist);

// Notifications
router.get('/notifications', getNotifications);
router.put('/notifications/read-all', markAllNotificationsRead);
router.put('/notifications/:id/read', markNotificationRead);

// Avatar
router.put('/avatar', uploadSingle, updateAvatar);

export default router;
