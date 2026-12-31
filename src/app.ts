import { parse } from 'node:querystring';
import express from 'express';
import { openDatabase } from './db/database.ts';
import { loadModules } from './modules/load.ts';
import { answerError, answerNotFound } from './shared/errors.ts';

export interface AppOptions {
  /** The SQLite file; its folder is made when it is missing. `:memory:` keeps nothing. */
  databasePath: string;
  /** The time now. The app reads the clock only through this, so that a test can set it. */
  now?: () => Date;
}

/** Builds the app without listening. `close` closes its database. */
export async function createApp({ databasePath, now = () => new Date() }: AppOptions) {
  const db = openDatabase(databasePath);
  const app = express();
  app.disable('x-powered-by');
  // Express's own parser drops what comes after 1000 parameters. Node's limit on the size of a request's head bounds their number.
  app.set('query parser', (query: string) => parse(query, '&', '=', { maxKeys: 0 }));
  app.use(express.json());
  for (const routes of await loadModules()) app.use(routes({ db, now }));
  app.use(answerNotFound);
  app.use(answerError);
  return { app, close: () => db.close() };
}
