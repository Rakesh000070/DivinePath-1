import type { Request, Response } from 'express';
import type { AuthService, PublicUser } from '../services/auth.service.ts';
import { sendSuccess } from '../utils/apiResponse.ts';
import type { LoginBody, RegisterBody } from '../validators/auth.validator.ts';

export function createAuthController(authService: AuthService) {
  return {
    async register(_req: Request, res: Response): Promise<void> {
      const body = res.locals.validated?.body as RegisterBody;
      const result = await authService.register(body);
      sendSuccess(
        res,
        {
          user: result.user,
          token: result.token,
          expiresIn: result.expiresIn,
        },
        {
          statusCode: 201,
          meta: { persistenceMode: result.persistenceMode },
        },
      );
    },

    async login(_req: Request, res: Response): Promise<void> {
      const body = res.locals.validated?.body as LoginBody;
      const result = await authService.login(body);
      sendSuccess(
        res,
        {
          user: result.user,
          token: result.token,
          expiresIn: result.expiresIn,
        },
        {
          meta: { persistenceMode: result.persistenceMode },
        },
      );
    },

    getCurrentUser(_req: Request, res: Response): void {
      const user = res.locals.authUser as PublicUser;
      sendSuccess(
        res,
        { user },
        {
          meta: {
            persistenceMode: res.locals.authPersistenceMode ?? 'mongodb',
          },
        },
      );
    },

    logout(_req: Request, res: Response): void {
      sendSuccess(res, {
        loggedOut: true,
        message: 'Signed out cleanly. Remove the access token on the client.',
      });
    },
  };
}
