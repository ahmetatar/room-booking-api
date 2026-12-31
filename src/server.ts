import { createApp } from './app.ts';
import { readConfig } from './config.ts';

const { port, databasePath } = readConfig(process.env);
const { app, close } = await createApp({ databasePath });
const server = app.listen(port, (error) => {
  if (error) throw error;
  const address = server.address();
  console.log(`listening on ${typeof address === 'object' && address ? address.port : port}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    server.close(close);
    server.closeAllConnections();
  });
}
