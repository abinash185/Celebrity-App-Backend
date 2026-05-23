import 'dotenv/config';
import createApp from './app';
import connectDB from './config/db';
import configureCloudinary from './config/cloudinary';
import configureGemini from './config/gemini';
import logger from './utils/logger';

const PORT = parseInt(process.env.PORT || '5000', 10);

const startServer = async (): Promise<void> => {
  try {
    // 1. Connect to MongoDB
    await connectDB();

    // 2. Configure Cloudinary
    configureCloudinary();

    // 3. Configure Gemini AI
    configureGemini();

    // 4. Create Express app
    const app = createApp();

    // 5. Start listening
    const server = app.listen(PORT, () => {
      logger.info(`
╔══════════════════════════════════════╗
║       StyleScan API Server           ║
╠══════════════════════════════════════╣
║  Status    : ✅ Running              ║
║  Port      : ${PORT}                      ║
║  Env       : ${process.env.NODE_ENV?.padEnd(20)}  ║
║  Health    : /health                 ║
╚══════════════════════════════════════╝
      `);
    });

    // Graceful shutdown
    const shutdown = (signal: string) => {
      logger.info(`\n${signal} received. Shutting down gracefully...`);
      server.close(() => {
        logger.info('HTTP server closed.');
        process.exit(0);
      });

      // Force close after 10s
      setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    // Unhandled errors
    process.on('unhandledRejection', (reason) => {
      logger.error(`Unhandled Promise Rejection: ${reason}`);
    });

    process.on('uncaughtException', (error) => {
      logger.error(`Uncaught Exception: ${error.message}`);
      process.exit(1);
    });

  } catch (error) {
    logger.error(`Failed to start server: ${error}`);
    process.exit(1);
  }
};

startServer();
