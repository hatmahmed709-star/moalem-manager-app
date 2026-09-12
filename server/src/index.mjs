import { buildApp } from './app.mjs';
import { assertRuntimeConfiguration, config } from './config.mjs';
import { closeDatabase } from './db.mjs';

assertRuntimeConfiguration();
const app = await buildApp();

async function shutdown(signal) {
  app.log.info({ signal }, 'Shutting down');
  await app.close();
  await closeDatabase();
  process.exit(0);
}

process.once('SIGINT', () => void shutdown('SIGINT'));
process.once('SIGTERM', () => void shutdown('SIGTERM'));

try {
  await app.listen({ host: config.host, port: config.port });
} catch (error) {
  app.log.error(error);
  await closeDatabase();
  process.exit(1);
}
