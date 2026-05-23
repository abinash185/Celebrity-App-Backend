import { Request, Response } from 'express';
import Product from '../models/Product';
import { PriceHistory } from '../models/index';
import { AuthRequest } from '../types';
import { sendSuccess, sendError, sendCreated, getPaginationParams } from '../utils/response';
import logger from '../utils/logger';

// GET /api/products/search
export const searchProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const { q, category, minPrice, maxPrice, brand, color, sortBy } = req.query;
    const { page, limit, skip } = getPaginationParams(req.query as Record<string, string>);

    const filter: Record<string, unknown> = { isActive: true };

    if (q) {
      filter.$text = { $search: q as string };
    }
    if (category) filter.category = (category as string).toLowerCase();
    if (brand) filter.brand = { $regex: brand, $options: 'i' };
    if (color) filter.colors = { $in: [(color as string).toLowerCase()] };

    if (minPrice || maxPrice) {
      filter['prices.price'] = {
        ...(minPrice && { $gte: parseInt(minPrice as string) }),
        ...(maxPrice && { $lte: parseInt(maxPrice as string) }),
      };
    }

    const sortOptions: Record<string, unknown> = {};
    switch (sortBy) {
      case 'price_asc':
        sortOptions['prices.price'] = 1;
        break;
      case 'price_desc':
        sortOptions['prices.price'] = -1;
        break;
      case 'rating':
        sortOptions.rating = -1;
        break;
      case 'newest':
        sortOptions.createdAt = -1;
        break;
      default:
        sortOptions.rating = -1;
    }

    const [products, total] = await Promise.all([
      Product.find(filter).sort(sortOptions).skip(skip).limit(limit).lean(),
      Product.countDocuments(filter),
    ]);

    sendSuccess(res, { products }, 'Products retrieved', 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    logger.error(`Search products error: ${error}`);
    sendError(res, 'Search failed', 500, String(error));
  }
};

// GET /api/products/:id
export const getProductById = async (req: Request, res: Response): Promise<void> => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product || !product.isActive) {
      sendError(res, 'Product not found', 404);
      return;
    }

    sendSuccess(res, { product }, 'Product retrieved');
  } catch (error) {
    logger.error(`Get product error: ${error}`);
    sendError(res, 'Failed to get product', 500, String(error));
  }
};

// GET /api/products/:id/price-compare
export const getPriceComparison = async (req: Request, res: Response): Promise<void> => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product || !product.isActive) {
      sendError(res, 'Product not found', 404);
      return;
    }

    // Sort prices cheapest first
    const sortedPrices = [...product.prices].sort((a, b) => a.price - b.price);

    const priceComparison = sortedPrices.map((price, index) => ({
      store: price.store,
      price: price.price,
      originalPrice: price.originalPrice,
      discount: price.discount,
      affiliateUrl: price.affiliateUrl,
      inStock: price.inStock,
      isBestPrice: index === 0,
      lastUpdated: price.lastUpdated,
    }));

    const savings = sortedPrices.length > 1
      ? sortedPrices[sortedPrices.length - 1].price - sortedPrices[0].price
      : 0;

    sendSuccess(res, {
      product: {
        _id: product._id,
        name: product.name,
        brand: product.brand,
        imageUrl: product.imageUrl,
      },
      priceComparison,
      bestPrice: sortedPrices[0]?.price || 0,
      bestStore: sortedPrices[0]?.store || '',
      maxSavings: savings,
    }, 'Price comparison retrieved');
  } catch (error) {
    logger.error(`Price comparison error: ${error}`);
    sendError(res, 'Failed to get price comparison', 500, String(error));
  }
};

// GET /api/products/:id/price-history
export const getPriceHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    const { store, days = '30' } = req.query;

    const daysAgo = new Date();
    daysAgo.setDate(daysAgo.getDate() - parseInt(days as string));

    const filter: Record<string, unknown> = {
      product: req.params.id,
      recordedAt: { $gte: daysAgo },
    };

    if (store) filter.store = store;

    const history = await PriceHistory.find(filter)
      .sort({ recordedAt: -1 })
      .limit(100)
      .lean();

    sendSuccess(res, { history, days: parseInt(days as string) }, 'Price history retrieved');
  } catch (error) {
    logger.error(`Price history error: ${error}`);
    sendError(res, 'Failed to get price history', 500, String(error));
  }
};

// GET /api/products/alternatives
export const getBudgetAlternatives = async (req: Request, res: Response): Promise<void> => {
  try {
    const { category, maxBudget, color, style } = req.query;

    if (!category || !maxBudget) {
      sendError(res, 'Category and maxBudget are required', 400);
      return;
    }

    const filter: Record<string, unknown> = {
      isActive: true,
      category: (category as string).toLowerCase(),
      'prices.price': { $lte: parseInt(maxBudget as string) },
    };

    if (color) filter.colors = { $in: [(color as string).toLowerCase()] };

    const alternatives = await Product.find(filter)
      .sort({ rating: -1 })
      .limit(10)
      .lean();

    sendSuccess(res, { alternatives, budget: parseInt(maxBudget as string) }, 'Budget alternatives retrieved');
  } catch (error) {
    logger.error(`Budget alternatives error: ${error}`);
    sendError(res, 'Failed to get alternatives', 500, String(error));
  }
};

// POST /api/products — Admin create product
export const createProduct = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const product = await Product.create(req.body);
    logger.info(`Product created: ${product._id}`);
    sendCreated(res, { product }, 'Product created');
  } catch (error) {
    logger.error(`Create product error: ${error}`);
    sendError(res, 'Failed to create product', 500, String(error));
  }
};

// PUT /api/products/:id — Admin update product
export const updateProduct = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!product) {
      sendError(res, 'Product not found', 404);
      return;
    }

    // Record price history if prices changed
    if (req.body.prices) {
      const historyEntries = req.body.prices.map((p: { store: string; price: number }) => ({
        product: product._id,
        store: p.store,
        price: p.price,
      }));
      await PriceHistory.insertMany(historyEntries);
    }

    sendSuccess(res, { product }, 'Product updated');
  } catch (error) {
    logger.error(`Update product error: ${error}`);
    sendError(res, 'Failed to update product', 500, String(error));
  }
};
