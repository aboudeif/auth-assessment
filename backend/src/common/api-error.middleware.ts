import type { ErrorRequestHandler } from 'express';

import { mapErrorToResponse } from './error-mapper';

/**
 * Errors thrown by Express middleware (malformed JSON, oversized body) never reach Nest's
 * exception filters, so they get the same contract here instead of Express's HTML/stack page.
 */
export const apiErrorMiddleware: ErrorRequestHandler = (error, _request, response, _next) => {
  const body = mapErrorToResponse(error);
  response.status(body.statusCode).json(body);
};
