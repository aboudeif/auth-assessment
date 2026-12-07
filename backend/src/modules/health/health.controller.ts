import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { ApiOkResponse, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import type { Connection } from 'mongoose';

import { ApiErrorDto } from '../auth/presentation/dto/api-error.dto';

/** Mongoose `readyState` value for an established connection. */
const CONNECTION_CONNECTED = 1;

@ApiTags('health')
@Controller({ path: 'health', version: '1' })
export class HealthController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Get()
  @ApiOkResponse({ description: 'The API and its database connection are up.' })
  @ApiServiceUnavailableResponse({
    type: ApiErrorDto,
    description:
      'The database connection is down; returns the stable SERVICE_UNAVAILABLE contract.',
  })
  async check(): Promise<{ status: 'ok' }> {
    if (this.connection.readyState !== CONNECTION_CONNECTED) {
      throw new ServiceUnavailableException();
    }
    try {
      // readyState can lag a dead connection, so confirm the server still answers.
      // `db` is undefined until the connection opens (mongoose 8 types it as such).
      await this.connection.db?.admin().ping();
    } catch {
      throw new ServiceUnavailableException();
    }
    return { status: 'ok' };
  }
}
