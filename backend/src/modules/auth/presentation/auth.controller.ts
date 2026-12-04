import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';

import type { AuthenticatedUser } from '../application/authenticated-user';
import { SignInUseCase } from '../application/use-cases/sign-in.use-case';
import { SignOutUseCase } from '../application/use-cases/sign-out.use-case';
import { SignUpUseCase } from '../application/use-cases/sign-up.use-case';
import { CurrentUser } from './current-user.decorator';
import { ApiErrorDto } from './dto/api-error.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { SignInDto } from './dto/sign-in.dto';
import { SignUpDto } from './dto/sign-up.dto';
import { toUserResponse } from './dto/user-response.dto';
import { SessionAuthGuard } from './session-auth.guard';
import { SessionCookieService } from './session-cookie.service';

const ERROR_RESPONSE = { type: ApiErrorDto };

@ApiTags('auth')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly signUpUseCase: SignUpUseCase,
    private readonly signInUseCase: SignInUseCase,
    private readonly signOutUseCase: SignOutUseCase,
    private readonly cookies: SessionCookieService,
  ) {}

  @Post('signup')
  @UseGuards(ThrottlerGuard)
  @ApiCreatedResponse({ type: AuthResponseDto, description: 'Account created and signed in.' })
  @ApiBadRequestResponse({ ...ERROR_RESPONSE, description: 'VALIDATION_FAILED, with field codes.' })
  @ApiConflictResponse({ ...ERROR_RESPONSE, description: 'EMAIL_ALREADY_EXISTS.' })
  @ApiForbiddenResponse({ ...ERROR_RESPONSE, description: 'FORBIDDEN_ORIGIN.' })
  @ApiTooManyRequestsResponse({ ...ERROR_RESPONSE, description: 'RATE_LIMITED.' })
  async signUp(
    @Body() dto: SignUpDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthResponseDto> {
    const { user, session } = await this.signUpUseCase.execute(dto);
    this.cookies.set(response, session);
    this.logger.log({ event: 'auth.signup.success', userId: user.id });
    return { user: toUserResponse(user) };
  }

  @Post('signin')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiBadRequestResponse({ ...ERROR_RESPONSE, description: 'VALIDATION_FAILED.' })
  @ApiUnauthorizedResponse({
    ...ERROR_RESPONSE,
    description: 'INVALID_CREDENTIALS (always generic).',
  })
  @ApiForbiddenResponse({ ...ERROR_RESPONSE, description: 'FORBIDDEN_ORIGIN.' })
  @ApiTooManyRequestsResponse({ ...ERROR_RESPONSE, description: 'RATE_LIMITED.' })
  async signIn(
    @Body() dto: SignInDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthResponseDto> {
    const { user, session } = await this.signInUseCase.execute({
      email: dto.email,
      password: dto.password,
      rememberMe: dto.rememberMe ?? false,
    });
    this.cookies.set(response, session);
    this.logger.log({ event: 'auth.signin.success', userId: user.id });
    return { user: toUserResponse(user) };
  }

  /** Idempotent: always clears the cookie, revokes the session if there is one. */
  @Post('signout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Session revoked and cookie cleared.' })
  @ApiForbiddenResponse({ ...ERROR_RESPONSE, description: 'FORBIDDEN_ORIGIN.' })
  async signOut(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const token = this.cookies.read(request);
    if (token) await this.signOutUseCase.execute(token);
    this.cookies.clear(response);
    this.logger.log({ event: 'auth.signout' });
  }

  @Get('me')
  @UseGuards(SessionAuthGuard)
  @ApiCookieAuth()
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiUnauthorizedResponse({ ...ERROR_RESPONSE, description: 'UNAUTHENTICATED.' })
  me(@CurrentUser() user: AuthenticatedUser): AuthResponseDto {
    return { user: toUserResponse(user) };
  }
}
