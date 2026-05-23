import { Router } from 'express';
import {
  chatWithStylist,
  getCelebrityStyle,
  checkOutfit,
  clearSession,
  getQuickSuggestions,
} from '../controllers/stylistController';
import { protect } from '../middleware/auth';
import { aiLimiter } from '../middleware/rateLimiter';

const router = Router();

// All stylist routes require auth + AI rate limiting
router.get('/suggestions', protect, getQuickSuggestions);
router.post('/chat', protect, aiLimiter, chatWithStylist);
router.post('/celebrity-style', protect, aiLimiter, getCelebrityStyle);
router.post('/check-outfit', protect, aiLimiter, checkOutfit);
router.delete('/clear-session', protect, clearSession);

export default router;
