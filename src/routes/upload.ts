import { Router } from 'express';
import { analyzeOutfit, analyzeOutfitFromUrl } from '../controllers/uploadController';
import { protect } from '../middleware/auth';
import { uploadSingle } from '../middleware/upload';
import { aiLimiter } from '../middleware/rateLimiter';

const router = Router();

// Both routes require auth and AI rate limiting
router.post('/analyze', protect, aiLimiter, uploadSingle, analyzeOutfit);
router.post('/analyze-url', protect, aiLimiter, analyzeOutfitFromUrl);

export default router;
