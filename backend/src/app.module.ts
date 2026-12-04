import { type DynamicModule, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { LoggerModule } from 'nestjs-pino';

import { ApiExceptionFilter } from './common/api-exception.filter';
import { OriginGuard } from './common/origin.guard';
import { buildPinoHttpOptions } from './common/pino-options';
import type { AppConfig } from './config/app-config';
import { ConfigurationModule } from './config/configuration.module';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './modules/health/health.module';

const DATABASE_SERVER_SELECTION_TIMEOUT_MS = 5_000;

@Module({})
export class AppModule {
  static forRoot(config: AppConfig): DynamicModule {
    return {
      module: AppModule,
      imports: [
        ConfigurationModule.forRoot(config),
        LoggerModule.forRoot({ pinoHttp: buildPinoHttpOptions(config) }),
        MongooseModule.forRoot(config.database.uri, {
          serverSelectionTimeoutMS: DATABASE_SERVER_SELECTION_TIMEOUT_MS,
        }),
        AuthModule,
        HealthModule,
      ],
      providers: [
        { provide: APP_GUARD, useClass: OriginGuard },
        { provide: APP_FILTER, useClass: ApiExceptionFilter },
      ],
    };
  }
}
