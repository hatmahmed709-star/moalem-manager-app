import crypto from 'node:crypto';
import Fastify from 'fastify';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import { config } from './config.mjs';
import { pool } from './db.mjs';
import { authenticateToken } from './services/auth-service.mjs';
import { authRoutes } from './routes/auth.mjs';
import { curriculumRoutes } from './routes/curriculum.mjs';
import { planRoutes } from './routes/plans.mjs';
import { schoolRoutes } from './routes/school.mjs';

function secureEqual(left, right) {
  const leftBuffer = Buffer.from(String(left || ''));
  const rightBuffer = Buffer.from(String(right || ''));
  return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

function bearerToken(request) {
  const value = request.headers.authorization || '';
  return value.startsWith('Bearer ') ? value.slice(7).trim() : '';
}

function isPublicRoute(request) {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  if (request.method === 'OPTIONS') return true;
  return (request.method === 'GET' && pathname === '/healthz')
    || (request.method === 'POST' && pathname === '/api/v1/auth/login');
}

function applyCors(request, reply) {
  const origin = request.headers.origin;
  const allowedOrigin = config.corsOrigins.find((configuredOrigin) => configuredOrigin === origin);
  if (!allowedOrigin) return;
  reply.header('Access-Control-Allow-Origin', allowedOrigin);
  reply.header('Vary', 'Origin');
  reply.header('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Server-API-Key');
  reply.header('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
}

export async function buildApp() {
  const app = Fastify({
    logger: {
      level: config.nodeEnv === 'production' ? 'info' : 'debug',
      redact: ['req.headers.authorization', 'req.headers.x-server-api-key', 'req.body.password']
    },
    bodyLimit: config.maxPdfBytes + 1024 * 1024,
    trustProxy: config.nodeEnv === 'production'
  });

  app.decorateRequest('auth', null);
  await app.register(rateLimit, { max: 180, timeWindow: '1 minute' });
  await app.register(multipart, {
    limits: { files: 1, fileSize: config.maxPdfBytes, fields: 10, parts: 12 }
  });

  app.addHook('onRequest', async (request, reply) => {
    applyCors(request, reply);
    if (request.method === 'OPTIONS') return reply.code(204).send();
  });

  app.addHook('onRequest', async (request, reply) => {
    if (isPublicRoute(request)) return;
    const apiKey = request.headers['x-server-api-key'];
    if (config.serverApiKey && secureEqual(apiKey, config.serverApiKey)) {
      request.auth = { user_id: null, username: 'service', role: 'ADMIN', method: 'api_key' };
      return;
    }
    const user = await authenticateToken(bearerToken(request));
    if (!user) return reply.code(401).send({ error: 'AUTH_REQUIRED', message: 'Authentication is required' });
    request.auth = { ...user, method: 'session' };
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && user.role !== 'ADMIN') {
      return reply.code(403).send({ error: 'READ_ONLY_ACCOUNT', message: 'This account can view data only' });
    }
  });

  app.addHook('onResponse', async (request, reply) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method) || reply.statusCode >= 400) return;
    if (request.url.startsWith('/api/v1/auth/login')) return;
    try {
      await pool.query(
        `INSERT INTO audit_log (actor_user_id, action, entity_type, entity_id, details_json)
         VALUES ($1, $2, 'http_request', $3, $4::jsonb)`,
        [
          request.auth?.user_id || null,
          `${request.method}_REQUEST`,
          request.id,
          JSON.stringify({ route: request.routeOptions?.url || request.url, status_code: reply.statusCode })
        ]
      );
    } catch (error) {
      request.log.error({ err: error }, 'Failed to record audit event');
    }
  });

  app.get('/healthz', async () => {
    await pool.query('SELECT 1');
    return { status: 'ok', service: 'moalem-manager-backend' };
  });
  await app.register(authRoutes, { prefix: '/api/v1/auth' });
  await app.register(schoolRoutes, { prefix: '/api/v1' });
  await app.register(curriculumRoutes, { prefix: '/api/v1/curriculum' });
  await app.register(planRoutes, { prefix: '/api/v1/plans' });

  app.setErrorHandler((error, request, reply) => {
    request.log.error({ err: error }, 'Request failed');
    let statusCode = error.statusCode && error.statusCode >= 400 ? error.statusCode : 500;
    if (error.code === '23505') statusCode = 409;
    if (error.code === '23503' || error.code === '23514' || error.code === '22P02') statusCode = 400;
    reply.code(statusCode).send({
      error: error.code || 'REQUEST_FAILED',
      message: statusCode >= 500 && config.nodeEnv === 'production' ? 'Internal server error' : error.message
    });
  });

  return app;
}
