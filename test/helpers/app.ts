import type { AddressInfo } from 'node:net';
import { createApp } from '../../src/app.ts';

export interface Answer {
  status: number;
  headers: Headers;
  /** The JSON of the answer, or null when it has no body. */
  body: any; // eslint-disable-line @typescript-eslint/no-explicit-any
}

export interface TestApp {
  url: string;
  send(method: string, path: string, body?: unknown, headers?: Record<string, string>): Promise<Answer>;
  stop(): Promise<void>;
}

/** Starts the app on a free port, with a database of its own unless a path is given. */
export async function startApp({ databasePath = ':memory:', now }: { databasePath?: string; now?: () => Date } = {}): Promise<TestApp> {
  const { app, close } = await createApp({ databasePath, now });
  const server = app.listen(0);
  await new Promise((resolve, reject) => server.once('listening', resolve).once('error', reject));
  const url = `http://localhost:${(server.address() as AddressInfo).port}`;
  return {
    url,
    async send(method, path, body, headers = {}) {
      const response = await fetch(url + path, {
        method,
        headers: body === undefined ? headers : { 'content-type': 'application/json', ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await response.text();
      return { status: response.status, headers: response.headers, body: text ? JSON.parse(text) : null };
    },
    async stop() {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      close();
    },
  };
}
