import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import { AppError, type ErrorDetail } from '../errors.js';

export interface ValidationSchemas {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

export interface ValidatedInput {
  body?: unknown;
  params?: unknown;
  query?: unknown;
}

/**
 * Validates request parts with Zod. Parsed values are stored in
 * `res.locals.input` (req.query is read-only in Express 5).
 * Read them with `getInput`.
 */
export function validate(schemas: ValidationSchemas) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const details: ErrorDetail[] = [];
    const input: ValidatedInput = {};

    const sources = {
      body: req.body,
      params: req.params,
      query: req.query,
    } as const;

    for (const key of ['body', 'params', 'query'] as const) {
      const schema = schemas[key];
      if (!schema) continue;

      const result = schema.safeParse(sources[key]);
      if (result.success) {
        input[key] = result.data;
      } else {
        for (const issue of result.error.issues) {
          const path = [key, ...issue.path.map(String)].join('.');
          details.push({ path, message: issue.message });
        }
      }
    }

    if (details.length > 0) {
      next(new AppError(400, 'VALIDATION_ERROR', 'Invalid request', details));
      return;
    }

    res.locals.input = input;
    next();
  };
}

export function getInput<T extends ValidatedInput>(res: Response): T {
  return res.locals.input as T;
}
