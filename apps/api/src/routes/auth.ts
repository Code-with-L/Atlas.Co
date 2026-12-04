import { Router } from 'express';
import type { AuthService } from '../services/auth-service.js';
import { clearCookie, readCookie } from '../identity/cookies.js';
import type { Config } from '../config.js';
import { getCorrelationId } from '../http/correlation.js';
import { principalOf, requirePrincipal } from '../http/auth.js';
import { serviceUnavailable } from '../http/errors.js';

export function createAuthRouter(config: Config, auth: AuthService | undefined): Router {
  const router = Router();

  function requireAuth(): AuthService {
    if (!auth) throw serviceUnavailable('Identity integration is not configured.');
    return auth;
  }

  router.get('/login', async (_req, res, next) => {
    try {
      const result = await requireAuth().beginLogin(res);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get('/callback', async (req, res, next) => {
    try {
      const context = await requireAuth().completeLogin(req, res, getCorrelationId(res));
      res.status(200).json({ status: 'authenticated', ...context });
    } catch (error) {
      next(error);
    }
  });

  router.get('/me', requirePrincipal, (req, res) => {
    const principal = principalOf(res);
    res.status(200).json({
      userId: principal?.userId,
      email: principal?.email ?? null,
      displayName: principal?.displayName ?? null,
    });
  });

  router.post('/logout', async (_req, res, next) => {
    try {
      const principal = principalOf(res);
      if (principal) {
        await requireAuth().logout(principal, getCorrelationId(res));
      }
      clearCookie(res, config, config.SESSION_COOKIE_NAME);
      clearCookie(res, config, 'atlas_auth_state');
      clearCookie(res, config, 'atlas_pkce');
      res.status(200).json({ status: 'signed_out' });
    } catch (error) {
      next(error);
    }
  });

  router.get('/session', (req, res) => {
    const sessionId = readCookie(req, config.SESSION_COOKIE_NAME);
    res.status(200).json({ hasSession: Boolean(sessionId && principalOf(res)) });
  });

  return router;
}
