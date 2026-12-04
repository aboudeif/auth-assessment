import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class SignInDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsString()
  readonly email!: string;

  @ApiProperty({ format: 'password' })
  @IsString()
  readonly password!: string;

  @ApiPropertyOptional({ description: 'Longer-lived session. Never stores the password.' })
  @IsOptional()
  @IsBoolean()
  readonly rememberMe?: boolean;
}
