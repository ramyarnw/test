import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors.js';

interface ErrorBody {
  error: {
    code: string;
    message: string;
    details?: { path: string; message: string }[];
  };
}

export function notFoundHandler(_req: Request, res: Response): void {
  const body: ErrorBody = {
    error: { code: 'ROUTE_NOT_FOUND', message: 'Route not found' },
  };
  res.status(404).json(body);
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    const body: ErrorBody = {
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    };
    res.status(err.status).json(body);
    return;
  }

  // Errors from express.json(): malformed JSON, oversized body, wrong type
  if (isBodyParserError(err)) {
    const isParseError = err.type === 'entity.parse.failed';
    const body: ErrorBody = {
      error: {
        code: isParseError ? 'VALIDATION_ERROR' : 'BAD_REQUEST',
        message: isParseError ? 'Malformed JSON body' : 'Invalid request body',
      },
    };
    res.status(err.status).json(body);
    return;
  }

  console.error('Unhandled error:', err);
  const body: ErrorBody = {
    error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
  };
  res.status(500).json(body);
}

interface BodyParserError extends Error {
  status: number;
  type: string;
}

function isBodyParserError(err: unknown): err is BodyParserError {
  return (
    err instanceof Error &&
    typeof (err as Partial<BodyParserError>).status === 'number' &&
    typeof (err as Partial<BodyParserError>).type === 'string'
  );
}
