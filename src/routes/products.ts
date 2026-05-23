import { Router } from 'express';
import {
  searchProducts,
  getProductById,
  getPriceComparison,
  getPriceHistory,
  getBudgetAlternatives,
  createProduct,
  updateProduct,
} from '../controllers/productsController';
import { protect, restrictTo } from '../middleware/auth';

const router = Router();

// Public routes
router.get('/search', searchProducts);
router.get('/alternatives', getBudgetAlternatives);
router.get('/:id', getProductById);
router.get('/:id/price-compare', getPriceComparison);
router.get('/:id/price-history', getPriceHistory);

// Admin only routes
router.post('/', protect, restrictTo('admin'), createProduct);
router.put('/:id', protect, restrictTo('admin'), updateProduct);

export default router;
