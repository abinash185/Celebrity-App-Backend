import { Response } from 'express';
import { AuthRequest } from '../types';
import { uploadImageBuffer } from '../services/cloudinaryService';
import { analyzeOutfitImage, generateBudgetAlternatives } from '../services/geminiService';
import Product from '../models/Product';
import { sendSuccess, sendError } from '../utils/response';
import logger from '../utils/logger';

// POST /api/upload/analyze
// Uploads image, runs Gemini AI analysis, finds matching products
export const analyzeOutfit = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.file) {
      sendError(res, 'No image file provided', 400);
      return;
    }

    // 1. Upload image to Cloudinary
    logger.info('Uploading outfit image to Cloudinary...');
    const uploadResult = await uploadImageBuffer(req.file.buffer, 'stylescan/uploads');

    // 2. Analyze with Gemini AI
    logger.info('Analyzing outfit with Gemini AI...');
    const analysis = await analyzeOutfitImage(uploadResult.url);

    // 3. Find matching products from DB
    logger.info('Finding matching products...');
    const matchingProducts = await findMatchingProducts(analysis);

    // 4. Get budget alternatives for first detected item
    let budgetAlternatives = null;
    if (analysis.detectedItems.length > 0) {
      const firstItem = analysis.detectedItems[0];
      try {
        budgetAlternatives = await generateBudgetAlternatives(
          `${firstItem.color} ${firstItem.style} ${firstItem.category}`,
          analysis.budgetRange.max,
          [1999, 2999, 4999]
        );
      } catch {
        logger.warn('Budget alternatives generation failed, continuing without');
      }
    }

    sendSuccess(res, {
      imageUrl: uploadResult.url,
      imagePublicId: uploadResult.publicId,
      analysis,
      matchingProducts,
      budgetAlternatives,
      totalProductsFound: matchingProducts.length,
    }, 'Outfit analyzed successfully');

  } catch (error) {
    logger.error(`Analyze outfit error: ${error}`);
    sendError(res, 'Failed to analyze outfit', 500, String(error));
  }
};

// POST /api/upload/analyze-url
// Analyze outfit from an image URL (for sharing screenshots)
export const analyzeOutfitFromUrl = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { imageUrl } = req.body;

    if (!imageUrl) {
      sendError(res, 'Image URL is required', 400);
      return;
    }

    // Validate URL format
    try {
      new URL(imageUrl);
    } catch {
      sendError(res, 'Invalid image URL', 400);
      return;
    }

    logger.info(`Analyzing outfit from URL: ${imageUrl}`);
    const analysis = await analyzeOutfitImage(imageUrl);
    const matchingProducts = await findMatchingProducts(analysis);

    sendSuccess(res, {
      imageUrl,
      analysis,
      matchingProducts,
      totalProductsFound: matchingProducts.length,
    }, 'Outfit analyzed successfully');

  } catch (error) {
    logger.error(`Analyze URL error: ${error}`);
    sendError(res, 'Failed to analyze outfit from URL', 500, String(error));
  }
};

// Helper: find products matching detected outfit items
const findMatchingProducts = async (analysis: Awaited<ReturnType<typeof analyzeOutfitImage>>) => {
  try {
    const searchTerms: string[] = [];

    analysis.detectedItems.forEach((item) => {
      searchTerms.push(item.category);
      searchTerms.push(item.color);
      searchTerms.push(item.style);
    });

    // Add tags from analysis
    searchTerms.push(...analysis.tags);

    // Remove duplicates
    const uniqueTerms = [...new Set(searchTerms)].filter(Boolean);

    if (uniqueTerms.length === 0) return [];

    const products = await Product.find({
      isActive: true,
      $or: [
        { tags: { $in: uniqueTerms } },
        { similarityTags: { $in: uniqueTerms } },
        { category: { $in: analysis.detectedItems.map((i) => i.category) } },
        { $text: { $search: uniqueTerms.slice(0, 5).join(' ') } },
      ],
    })
      .limit(20)
      .sort({ rating: -1 });

    // Add similarity score to each product
    const productsWithScore = products.map((product) => {
      const productTags = [...product.tags, ...product.similarityTags, product.category];
      const matchCount = uniqueTerms.filter((term) =>
        productTags.some((tag) => tag.toLowerCase().includes(term.toLowerCase()))
      ).length;
      const similarityScore = Math.min(95, Math.round((matchCount / uniqueTerms.length) * 100));

      return {
        ...product.toObject(),
        similarityScore: Math.max(60, similarityScore),
      };
    });

    // Sort by similarity score
    return productsWithScore.sort((a, b) => b.similarityScore - a.similarityScore);
  } catch (error) {
    logger.error(`Product matching error: ${error}`);
    return [];
  }
};
