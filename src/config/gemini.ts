import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import logger from '../utils/logger';

let genAI: GoogleGenerativeAI | null = null;
let visionModel: GenerativeModel | null = null;
let textModel: GenerativeModel | null = null;

const configureGemini = (): void => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    logger.warn('⚠️  GEMINI_API_KEY not configured - AI features will be disabled');
    return;
  }

  genAI = new GoogleGenerativeAI(apiKey);

  // Gemini 1.5 Flash - fast, free, multimodal (image + text)
  visionModel = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

  // Gemini 1.5 Flash for text/chat
  textModel = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

  logger.info('✅ Gemini AI configured');
};

const getVisionModel = (): GenerativeModel => {
  if (!visionModel) {
    throw new Error('Gemini Vision Model not initialized. Check GEMINI_API_KEY.');
  }
  return visionModel;
};

const getTextModel = (): GenerativeModel => {
  if (!textModel) {
    throw new Error('Gemini Text Model not initialized. Check GEMINI_API_KEY.');
  }
  return textModel;
};

export { getVisionModel, getTextModel };
export default configureGemini;
