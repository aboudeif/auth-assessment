import type { Server } from 'node:http';

import { HttpStatus, VersioningType } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { json, type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';

import { apiErrorMiddleware } from './common/api-error.middleware';
import { createValidationPipe } from './common/validation';
import type { AppConfig } from './config/app-config';
import { ApiErrorDto } from './modules/auth/presentation/dto/api-error.dto';

export const API_PREFIX = 'api';
const DOCS_PATH = `/${API_PREFIX}/docs`;
const API_DOCUMENT_VERSION = '1.0';
const CORS_PREFLIGHT_MAX_AGE_SECONDS = 600;

/**
 * Shared by `main.ts` and the e2e tests so both run the exact same pipeline.
 * The app must be created with `bodyParser: false`; the JSON parser is added here with a size limit.
 */
export function configureApp(app: NestExpressApplication, config: AppConfig): void {
  if (config.http.trustProxyHops > 0) app.set('trust proxy', config.http.trustProxyHops);

  const apiHelmet = helmet();
  // Swagger UI needs inline scripts and styles, so it gets helmet without CSP (dev only).
  const docsHelmet = helmet({ contentSecurityPolicy: false });
  app.use((request: Request, response: Response, next: NextFunction) => {
    const isDevelopmentDocsRequest =
      config.swaggerEnabled &&
      config.environment !== 'production' &&
      request.path.startsWith(DOCS_PATH);
    (isDevelopmentDocsRequest ? docsHelmet : apiHelmet)(request, response, next);
  });

  app.use(json({ limit: config.http.bodyLimitBytes }));
  app.use(apiErrorMiddleware);
  app.use(cookieParser());

  app.enableCors({
    origin: [...config.cors.origins],
    credentials: true,
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'X-Request-Id'],
    maxAge: CORS_PREFLIGHT_MAX_AGE_SECONDS,
  });

  app.setGlobalPrefix(API_PREFIX);
  app.enableVersioning({ type: VersioningType.URI });
  app.useGlobalPipes(createValidationPipe());

  // Node's requestTimeout limits receiving the complete request from the client; it is not
  // an application-handler or database-query execution timeout.
  (app.getHttpServer() as Server).requestTimeout = config.http.requestReceiveTimeoutMs;
  app.enableShutdownHooks();

  if (config.swaggerEnabled) setUpSwagger(app, config);
}

function setUpSwagger(app: NestExpressApplication, config: AppConfig): void {
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Auth API')
      .setDescription('Sign up, sign in and session management.')
      .setVersion(API_DOCUMENT_VERSION)
      .addServer(
        'http://localhost:8080',
        'Local full-stack Docker runtime (Nginx same-origin entry point)',
      )
      .addServer('http://localhost:3000', 'Local backend in direct development')
      .addTag('auth', 'Sign-up, sign-in, sign-out and the current session')
      .addTag('health', 'Readiness of the API and its database connection')
      .addCookieAuth(config.cookie.name)
      // No single operation returns 404 for its own resource. This documents the
      // platform-level response for unknown routes under /api/v1, which the error
      // mapper turns into the stable NOT_FOUND contract.
      .addGlobalResponse(HttpStatus.NOT_FOUND, {
        type: ApiErrorDto,
        description: 'No route matches the requested path under /api/v1 (code NOT_FOUND).',
      })
      .build(),
  );
  SwaggerModule.setup(DOCS_PATH, app, document);
}
