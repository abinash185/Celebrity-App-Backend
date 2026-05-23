import { Response } from 'express';
import { AuthRequest, IStylistMessage } from '../types';
import {
  generateStylistResponse,
  findCelebrityStyle,
  checkOutfitCompatibility,
} from '../services/geminiService';
import { sendSuccess, sendError } from '../utils/response';
import logger from '../utils/logger';

// In-memory session store (use Redis in production)
const conversationSessions = new Map<string, IStylistMessage[]>();

// POST /api/stylist/chat
export const chatWithStylist = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { message, sessionId } = req.body;

    if (!message || message.trim().length === 0) {
      sendError(res, 'Message is required', 400);
      return;
    }

    if (message.length > 500) {
      sendError(res, 'Message too long. Max 500 characters.', 400);
      return;
    }

    const userId = req.user?.userId || 'anonymous';
    const session = sessionId || userId;

    // Get or create conversation history
    const history = conversationSessions.get(session) || [];

    // Add user message to history
    const userMessage: IStylistMessage = {
      role: 'user',
      content: message,
      timestamp: new Date(),
    };
    history.push(userMessage);

    // Generate AI response
    const aiResponse = await generateStylistResponse(
      message,
      history.slice(-8), // Last 8 messages for context
    );

    // Add AI response to history
    const assistantMessage: IStylistMessage = {
      role: 'assistant',
      content: aiResponse.message,
      timestamp: new Date(),
    };
    history.push(assistantMessage);

    // Keep last 20 messages in session
    const trimmedHistory = history.slice(-20);
    conversationSessions.set(session, trimmedHistory);

    // Auto-cleanup old sessions (keep max 1000 sessions)
    if (conversationSessions.size > 1000) {
      const firstKey = conversationSessions.keys().next().value;
      if (firstKey) conversationSessions.delete(firstKey);
    }

    sendSuccess(res, {
      sessionId: session,
      message: aiResponse.message,
      outfitItems: aiResponse.outfitItems || null,
      totalBudget: aiResponse.totalBudget || null,
      styleNotes: aiResponse.styleNotes || null,
      historyLength: trimmedHistory.length,
    }, 'Stylist response generated');

  } catch (error) {
    logger.error(`Stylist chat error: ${error}`);
    sendError(res, 'Failed to get stylist response', 500, String(error));
  }
};

// POST /api/stylist/celebrity-style
export const getCelebrityStyle = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { celebrity, occasion, budget } = req.body;

    if (!celebrity) {
      sendError(res, 'Celebrity name is required', 400);
      return;
    }

    const styleResponse = await findCelebrityStyle(celebrity, occasion, budget);

    sendSuccess(res, {
      celebrity,
      occasion: occasion || 'casual',
      budget: budget || null,
      ...styleResponse,
    }, `${celebrity} style generated`);

  } catch (error) {
    logger.error(`Celebrity style error: ${error}`);
    sendError(res, 'Failed to get celebrity style', 500, String(error));
  }
};

// POST /api/stylist/check-outfit
export const checkOutfit = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { items } = req.body;

    if (!items || !Array.isArray(items) || items.length < 2) {
      sendError(res, 'At least 2 outfit items are required', 400);
      return;
    }

    const result = await checkOutfitCompatibility(items);

    sendSuccess(res, {
      items,
      compatibilityScore: result.score,
      feedback: result.feedback,
      suggestions: result.suggestions,
    }, 'Outfit compatibility checked');

  } catch (error) {
    logger.error(`Check outfit error: ${error}`);
    sendError(res, 'Failed to check outfit', 500, String(error));
  }
};

// DELETE /api/stylist/clear-session
export const clearSession = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.body;
    const session = sessionId || req.user?.userId;

    if (session) {
      conversationSessions.delete(session);
    }

    sendSuccess(res, null, 'Conversation cleared');
  } catch (error) {
    logger.error(`Clear session error: ${error}`);
    sendError(res, 'Failed to clear session', 500, String(error));
  }
};

// GET /api/stylist/suggestions
export const getQuickSuggestions = async (_req: AuthRequest, res: Response): Promise<void> => {
  const suggestions = [
    { id: '1', label: 'Virat Kohli Style', query: 'Show me Virat Kohli style under ₹3000' },
    { id: '2', label: 'Korean Streetwear', query: 'Suggest Korean streetwear for men' },
    { id: '3', label: 'Office Fit ₹5K', query: 'Create office outfit under ₹5000' },
    { id: '4', label: 'Date Night Look', query: 'Best date night outfit under ₹4000' },
    { id: '5', label: 'Festival Outfit', query: 'Traditional festival outfit fusion style' },
    { id: '6', label: 'Airport Look', query: 'Deepika Padukone style airport look under ₹6000' },
    { id: '7', label: 'Y2K Aesthetic', query: 'Y2K aesthetic outfits for women under ₹3000' },
    { id: '8', label: 'Gym Wear', query: 'Stylish gym and athleisure outfit under ₹2000' },
  ];

  sendSuccess(res, { suggestions }, 'Quick suggestions retrieved');
};
