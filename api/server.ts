/**
 * local server entry file, for local development only
 * In Vercel production, this file is not used as a serverless function.
 */
import app from './app.js';

const PORT = process.env.PORT || 3001;

// 只在非 Vercel 环境下启动本地服务器
if (!process.env.VERCEL) {
  const server = app.listen(PORT, () => {
    console.log(`Server ready on port ${PORT}`);
  });

  process.on('SIGTERM', () => {
    console.log('SIGTERM signal received');
    server.close(() => {
      console.log('Server closed');
      process.exit(0);
    });
  });

  process.on('SIGINT', () => {
    console.log('SIGINT signal received');
    server.close(() => {
      console.log('Server closed');
      process.exit(0);
    });
  });
}

export default app;
