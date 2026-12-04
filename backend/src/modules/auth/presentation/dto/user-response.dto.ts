import { ApiProperty } from '@nestjs/swagger';

import type { AuthenticatedUser } from '../../application/authenticated-user';

export class UserResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;
}

export function toUserResponse(user: AuthenticatedUser): UserResponseDto {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    createdAt: user.createdAt.toISOString(),
  };
}
