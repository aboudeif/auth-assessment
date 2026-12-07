import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

import {
  EMAIL_POLICY,
  NAME_POLICY,
  PASSWORD_POLICY,
} from '../../../users/domain/credentials-policy';

/**
 * DTOs check shape and types only. Business rules (formats, lengths, character classes) live in
 * the domain credentials policy and are enforced by the use case, so there is one source of truth.
 */
export class SignUpDto {
  @ApiProperty({
    example: 'user@example.com',
    maxLength: EMAIL_POLICY.MAX_LENGTH,
    description: 'Trimmed and normalized to lowercase. Must be a valid email address.',
  })
  @IsString()
  readonly email!: string;

  @ApiProperty({
    example: 'Abdallah',
    minLength: NAME_POLICY.MIN_LENGTH,
    maxLength: NAME_POLICY.MAX_LENGTH,
    description: 'Trimmed before validation.',
  })
  @IsString()
  readonly name!: string;

  @ApiProperty({
    description: 'At least one letter, one number and one special character.',
    minLength: PASSWORD_POLICY.MIN_LENGTH,
    maxLength: PASSWORD_POLICY.MAX_LENGTH,
    format: 'password',
  })
  @IsString()
  readonly password!: string;
}
