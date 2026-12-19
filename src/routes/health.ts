import type { FastifyPluginAsync } from 'fastify';
import { EDITION } from '../edition.js';

export const healthRoutes: FastifyPluginAsync = async (app) => {
  // Lo usará también el "latido" externo (healthchecks) y el monitor cruzado entre nodos.
  app.get('/health', async () => ({ ok: true, app: EDITION, ts: Math.floor(Date.now() / 1000) }));
};
