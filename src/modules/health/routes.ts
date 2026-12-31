import { Router } from 'express';
import type { ModuleContext } from '../load.ts';

export default function healthRoutes({ db }: ModuleContext) {
  const router = Router();
  router.get('/health', (_req, res) => {
    db.prepare('SELECT 1').get();
    res.json({ status: 'ok' });
  });
  return router;
}
