import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { ERROR_CODES } from '../../../../shared/errors/error-codes';

/** Documents the error contract for Swagger. Runtime errors are built by the error mapper. */
export class ApiErrorDto {
  @ApiProperty()
  statusCode!: number;

  @ApiProperty({ enum: Object.values(ERROR_CODES), description: 'Stable, translatable code.' })
  code!: string;

  @ApiProperty({ description: 'English fallback for developers; clients translate by code.' })
  message!: string;

  @ApiPropertyOptional({
    description: 'Field name to violation codes, e.g. { "password": ["PASSWORD_TOO_SHORT"] }.',
    type: 'object',
    additionalProperties: { type: 'array', items: { type: 'string' } },
  })
  details?: Record<string, string[]>;
}
