import { getVisionModel, getTextModel } from '../config/gemini';
import { IOutfitAnalysis, IStylistResponse, IStylistMessage } from '../types';
import logger from '../utils/logger';

// ─── Outfit Analysis from Image ────────────────────────────────────────────
export const analyzeOutfitImage = async (
  imageUrl: string
): Promise<IOutfitAnalysis> => {
  try {
    const model = getVisionModel();

    const prompt = `You are an expert Indian fashion analyst. Analyze this outfit image thoroughly.

Return ONLY a valid JSON object (no markdown, no explanation) with this exact structure:
{
  "detectedItems": [
    {
      "category": "jacket|shirt|dress|trousers|shoes|bag|watch|jewellery|sunglasses|etc",
      "color": "primary color of this item",
      "style": "style description like oversized, fitted, flowy, etc",
      "description": "detailed description of this specific item",
      "confidence": 85
    }
  ],
  "overallStyle": "overall style like Smart Casual, Streetwear, Bollywood Glam, etc",
  "occasion": "Airport Look|Red Carpet|Street Style|Casual Outing|Office|Party|Wedding|etc",
  "colorPalette": ["color1", "color2", "color3"],
  "celebrity": "celebrity name if recognizable or null",
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
  "budgetRange": {
    "min": 2000,
    "max": 8000,
    "currency": "INR"
  }
}

Focus on: Indian fashion context, Bollywood influence, streetwear trends popular in India.
Detect ALL visible clothing items, accessories, shoes, bags, jewellery, watches.`;

    // Fetch image as base64
    const response = await fetch(imageUrl);
    const arrayBuffer = await response.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    const mimeType = response.headers.get('content-type') || 'image/jpeg';

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: base64,
          mimeType: mimeType as 'image/jpeg' | 'image/png' | 'image/webp',
        },
      },
    ]);

    const text = result.response.text().trim();

    // Clean JSON if wrapped in markdown
    const jsonStr = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const analysis = JSON.parse(jsonStr) as IOutfitAnalysis;

    logger.info(`Outfit analysis complete: ${analysis.detectedItems.length} items detected`);
    return analysis;
  } catch (error) {
    logger.error(`Gemini outfit analysis failed: ${error}`);
    throw new Error('Failed to analyze outfit. Please try again.');
  }
};

// ─── AI Fashion Stylist Chat ───────────────────────────────────────────────
export const generateStylistResponse = async (
  userMessage: string,
  conversationHistory: IStylistMessage[],
  userBudget?: { min: number; max: number }
): Promise<IStylistResponse> => {
  try {
    const model = getTextModel();

    const systemPrompt = `You are StyleScan's AI Fashion Stylist — an expert in Indian fashion, Bollywood styles, streetwear, and celebrity looks.

Your expertise includes:
- Bollywood celebrity fashion (Deepika Padukone, Ranveer Singh, Alia Bhatt, Virat Kohli, etc.)
- Indian streetwear trends
- Airport looks
- Korean fashion (K-style) popular in India
- Budget-conscious styling
- Indian brands: Myntra, AJIO, H&M India, Zara India, FabIndia, W, AND, etc.
- Price ranges in Indian Rupees (₹)

${userBudget ? `User's budget: ₹${userBudget.min} - ₹${userBudget.max}` : ''}

Return ONLY valid JSON (no markdown):
{
  "message": "Your conversational response here",
  "outfitItems": [
    {
      "category": "item category",
      "description": "specific item description with color and style",
      "priceRange": "₹999 - ₹2499",
      "searchQuery": "search term for this item on Myntra/AJIO"
    }
  ],
  "totalBudget": 3500,
  "styleNotes": "additional styling tips"
}

If no outfit recommendation, set outfitItems to null.
Always stay within user budget. Give specific, actionable advice.`;

    // Build conversation for context
    const conversationText = conversationHistory
      .slice(-6) // Last 6 messages for context
      .map((m) => `${m.role === 'user' ? 'User' : 'Stylist'}: ${m.content}`)
      .join('\n');

    const fullPrompt = `${systemPrompt}

Previous conversation:
${conversationText}

User: ${userMessage}

Respond as the Stylist:`;

    const result = await model.generateContent(fullPrompt);
    const text = result.response.text().trim();
    const jsonStr = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const response = JSON.parse(jsonStr) as IStylistResponse;

    logger.info('Stylist response generated');
    return response;
  } catch (error) {
    logger.error(`Gemini stylist failed: ${error}`);
    return {
      message: "I'm having trouble generating a response right now. Please try again!",
      outfitItems: undefined,
    };
  }
};

// ─── Budget Alternative Generator ─────────────────────────────────────────
export const generateBudgetAlternatives = async (
  itemDescription: string,
  originalPrice: number,
  targetBudgets: number[]
): Promise<Array<{
  budget: number;
  label: string;
  searchQuery: string;
  description: string;
  stores: string[];
}>> => {
  try {
    const model = getTextModel();

    const prompt = `You are a budget fashion expert. Find affordable alternatives for:

Original item: ${itemDescription}
Original price: ₹${originalPrice}
Target budgets: ${targetBudgets.map((b) => `₹${b}`).join(', ')}

Return ONLY valid JSON array:
[
  {
    "budget": 1999,
    "label": "Best Deal",
    "searchQuery": "specific search term for Myntra/AJIO",
    "description": "what alternative to look for",
    "stores": ["Myntra", "AJIO"]
  }
]

For each target budget, suggest a realistic Indian fashion alternative.
Focus on: Myntra, AJIO, H&M, Zara, Amazon India, Flipkart Fashion.`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const jsonStr = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(jsonStr);
  } catch (error) {
    logger.error(`Budget alternatives generation failed: ${error}`);
    throw new Error('Failed to generate budget alternatives');
  }
};

// ─── Celebrity Style Finder ────────────────────────────────────────────────
export const findCelebrityStyle = async (
  celebrityName: string,
  occasion?: string,
  budget?: number
): Promise<IStylistResponse> => {
  try {
    const model = getTextModel();

    const prompt = `You are a Bollywood and celebrity fashion expert.

Celebrity: ${celebrityName}
Occasion: ${occasion || 'casual'}
Budget: ${budget ? `₹${budget}` : 'flexible'}

Create a complete outfit inspired by ${celebrityName}'s signature style.

Return ONLY valid JSON:
{
  "message": "Description of ${celebrityName}'s style and how to recreate it",
  "outfitItems": [
    {
      "category": "item type",
      "description": "specific item matching celebrity's style",
      "priceRange": "₹X - ₹Y",
      "searchQuery": "search term for Myntra/AJIO"
    }
  ],
  "totalBudget": 0,
  "styleNotes": "key styling tips to look like ${celebrityName}"
}`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const jsonStr = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(jsonStr) as IStylistResponse;
  } catch (error) {
    logger.error(`Celebrity style finder failed: ${error}`);
    throw new Error('Failed to find celebrity style');
  }
};

// ─── Outfit Compatibility Checker ─────────────────────────────────────────
export const checkOutfitCompatibility = async (
  items: string[]
): Promise<{
  score: number;
  feedback: string;
  suggestions: string[];
}> => {
  try {
    const model = getTextModel();

    const prompt = `Rate how well these clothing items work together as an outfit:
Items: ${items.join(', ')}

Return ONLY valid JSON:
{
  "score": 85,
  "feedback": "Overall outfit assessment",
  "suggestions": ["suggestion 1", "suggestion 2", "suggestion 3"]
}

Score 0-100. Consider: color coordination, style cohesion, occasion appropriateness.`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const jsonStr = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(jsonStr);
  } catch (error) {
    logger.error(`Outfit compatibility check failed: ${error}`);
    throw new Error('Failed to check outfit compatibility');
  }
};
