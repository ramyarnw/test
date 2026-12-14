import express from 'express';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { userRouter } from './modules/users/user.routes.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/v1/users', userRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
