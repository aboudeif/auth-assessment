import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class SignInDto {
  @ApiProperty({
    example: 'user@example.com',
    description: 'Whitespace is trimmed and the address is normalized to lowercase.',
  })
  @IsString()
  readonly email!: string;

  @ApiProperty({ format: 'password' })
  @IsString()
  readonly password!: string;

  @ApiPropertyOptional({
    default: false,
    description: 'Requests a longer-lived session. Omitted values are treated as false.',
  })
  @IsOptional()
  @IsBoolean()
  readonly rememberMe?: boolean;
}
