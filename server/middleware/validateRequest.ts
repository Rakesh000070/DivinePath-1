import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ZodType } from 'zod';
import { ValidationError } from '../utils/AppError.ts';

export interface RequestValidationSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

export interface ValidatedRequestData {
  body?: unknown;
  query?: unknown;
  params?: unknown;
}

export function validateRequest(schemas: RequestValidationSchemas): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    const validated: ValidatedRequestData = {};
    const details: Array<{ field: string; message: string }> = [];

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            field: issue.path.length > 0 ? `params.${issue.path.join('.')}` : 'params',
            message: issue.message,
          });
        }
      } else {
        validated.params = result.data;
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            field: issue.path.length > 0 ? `query.${issue.path.join('.')}` : 'query',
            message: issue.message,
          });
        }
      } else {
        validated.query = result.data;
      }
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            field: issue.path.length > 0 ? `body.${issue.path.join('.')}` : 'body',
            message: issue.message,
          });
        }
      } else {
        validated.body = result.data;
      }
    }

    if (details.length > 0) {
      next(new ValidationError('Invalid request input.', details));
      return;
    }

    res.locals.validated = validated;
    next();
  };
}
