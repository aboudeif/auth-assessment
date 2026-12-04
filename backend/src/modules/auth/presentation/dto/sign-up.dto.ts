import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

import { NAME_POLICY, PASSWORD_POLICY } from '../../../users/domain/credentials-policy';

/**
 * DTOs check shape and types only. Business rules (formats, lengths, character classes) live in
 * the domain credentials policy and are enforced by the use case, so there is one source of truth.
 */
export class SignUpDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsString()
  readonly email!: string;

  @ApiProperty({ example: 'Abdallah', minLength: NAME_POLICY.MIN_LENGTH })
  @IsString()
  readonly name!: string;

  @ApiProperty({
    description: 'At least one letter, one number and one special character.',
    minLength: PASSWORD_POLICY.MIN_LENGTH,
    format: 'password',
  })
  @IsString()
  readonly password!: string;
}
