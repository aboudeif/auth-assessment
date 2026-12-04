import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

import type { Options } from 'pino-http';

import type { AppConfig } from '../config/app-config';

export const REQUEST_ID_HEADER = 'x-request-id';
const ACCEPTED_REQUEST_ID = /^[A-Za-z0-9._-]{8,64}$/;
const HEALTH_PATH_SUFFIX = '/health';

/** Reuses a well-formed incoming request id (for tracing across proxies), else creates one. */
function generateRequestId(request: IncomingMessage, response: ServerResponse): string {
  const incoming = request.headers[REQUEST_ID_HEADER];
  const requestId =
    typeof incoming === 'string' && ACCEPTED_REQUEST_ID.test(incoming) ? incoming : randomUUID();
  response.setHeader(REQUEST_ID_HEADER, requestId);
  return requestId;
}

/** Structured logs; cookies and auth headers are redacted, request bodies are never logged. */
export function buildPinoHttpOptions(config: AppConfig): Options {
  return {
    level: config.logLevel,
    genReqId: generateRequestId,
    redact: {
      paths: ['req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]'],
      censor: '[redacted]',
    },
    autoLogging: { ignore: (request) => request.url?.endsWith(HEALTH_PATH_SUFFIX) === true },
  };
}
