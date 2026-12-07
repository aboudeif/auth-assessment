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
    description: 'The database connection is down; returns the stable INTERNAL_ERROR contract.',
  })
  check(): { status: 'ok' } {
    if (this.connection.readyState !== CONNECTION_CONNECTED) {
      throw new ServiceUnavailableException();
    }
    return { status: 'ok' };
  }
}
