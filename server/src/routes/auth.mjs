import { login, logout } from '../services/auth-service.mjs';

function bearerToken(request) {
  const value = request.headers.authorization || '';
  return value.startsWith('Bearer ') ? value.slice(7).trim() : '';
}

export async function authRoutes(app) {
  app.post('/login', { config: { rateLimit: { max: 5, timeWindow: '15 minutes' } } }, async (request, reply) => {
    const { username, password } = request.body || {};
    if (typeof username !== 'string' || typeof password !== 'string') {
      return reply.code(400).send({ error: 'username and password are required' });
    }
    return login(username, password);
  });

  app.post('/logout', async (request, reply) => {
    await logout(bearerToken(request));
    return reply.code(204).send();
  });
}
