import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { apiLimiter } from './middleware/rateLimiter';
import { sendError } from './utils/response';
import logger from './utils/logger';

// Routes
import authRoutes from './routes/auth';
import looksRoutes from './routes/looks';
import uploadRoutes from './routes/upload';
import productsRoutes from './routes/products';
import stylistRoutes from './routes/stylist';
import userRoutes from './routes/user';

const createApp = (): Application => {
  const app = express();

  // ─── Security Middleware ─────────────────────────────────────────────────
  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }));

  app.use(cors({
    origin: process.env.CLIENT_URL || '*',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }));

  // ─── Body Parsing ────────────────────────────────────────────────────────
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // ─── Logging ─────────────────────────────────────────────────────────────
  if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
  } else {
    app.use(morgan('combined', {
      stream: { write: (message) => logger.info(message.trim()) },
    }));
  }

  // ─── Global Rate Limit ───────────────────────────────────────────────────
  app.use('/api', apiLimiter);

  // ─── Health Check ────────────────────────────────────────────────────────
  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      message: '✅ StyleScan API is running',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV,
      version: '1.0.0',
    });
  });

  // ─── API Routes ──────────────────────────────────────────────────────────
  app.use('/api/auth', authRoutes);
  app.use('/api/looks', looksRoutes);
  app.use('/api/upload', uploadRoutes);
  app.use('/api/products', productsRoutes);
  app.use('/api/stylist', stylistRoutes);
  app.use('/api/user', userRoutes);

  // ─── 404 Handler ─────────────────────────────────────────────────────────
  app.use((_req: Request, res: Response) => {
    sendError(res, 'Route not found', 404);
  });

  // ─── Global Error Handler ────────────────────────────────────────────────
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    logger.error(`Unhandled error: ${err.message}\n${err.stack}`);
    sendError(res, err.message || 'Internal server error', 500, err.stack);
  });

  return app;
};

export default createApp;
