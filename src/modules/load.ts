import { existsSync, readdirSync } from 'node:fs';
import type { DatabaseSync } from 'node:sqlite';
import type { Router } from 'express';

/** What every module gets from the app. */
export interface ModuleContext {
  db: DatabaseSync;
  now: () => Date;
}

/** The default export of a module's `routes.ts`. */
export type ModuleRoutes = (context: ModuleContext) => Router;

/** Finds `<name>/routes.ts` of every module, so that a new one changes no file that others change too. */
export async function loadModules(): Promise<ModuleRoutes[]> {
  const names = readdirSync(import.meta.dirname, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
  const files = names.map((name) => new URL(`${name}/routes.ts`, import.meta.url)).filter((file) => existsSync(file));
  return Promise.all(files.map(async (file) => ((await import(file.href)) as { default: ModuleRoutes }).default));
}
