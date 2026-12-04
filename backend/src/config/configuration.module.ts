import { type DynamicModule, Global, Module } from '@nestjs/common';

import type { AppConfig } from './app-config';
import { APP_CONFIG } from './app-config.token';

/** Exposes the already validated configuration. Config is parsed once, before Nest boots. */
@Global()
@Module({})
export class ConfigurationModule {
  static forRoot(config: AppConfig): DynamicModule {
    return {
      module: ConfigurationModule,
      providers: [{ provide: APP_CONFIG, useValue: config }],
      exports: [APP_CONFIG],
    };
  }
}
