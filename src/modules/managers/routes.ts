import { Router } from 'express';
import type { ModuleContext } from '../load.ts';
import { listManagers } from './service.ts';
import { signedInManager } from './signed-in-manager.ts';

export default function managerRoutes({ db, now }: ModuleContext) {
  const router = Router();
  router.get('/managers', (req, res) => {
    signedInManager({ db, now }, req);
    res.json({ managers: listManagers(db) });
  });
  return router;
}
