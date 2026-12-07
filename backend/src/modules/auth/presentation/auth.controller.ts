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
  ApiHeader,
  ApiInternalServerErrorResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiPayloadTooLargeResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { SkipThrottle, Throttle, ThrottlerGuard } from '@nestjs/throttler';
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
  // The budget itself lives in AuthModule (THROTTLE_LIMIT / THROTTLE_TTL_SECONDS); the
  // empty override only names this route's bucket. With named throttlers the guard
  // checks every configured bucket unless skipped, so @SkipThrottle is what keeps
  // the signin bucket off this route. Do not put literal numbers here: the Postman
  // core suite issues more than 5 sign-ups from one client and relies on
  // THROTTLE_LIMIT=20.
  @Throttle({ signup: {} })
  @SkipThrottle({ signin: true })
  @ApiCreatedResponse({
    type: AuthResponseDto,
    description:
      'Account created and signed in. Sets the HttpOnly, SameSite=Strict, Path=/ session cookie.',
    headers: {
      'Set-Cookie': {
        description:
          'Host-only session cookie. Secure in production; persistent Expires is used for Remember me.',
        schema: { type: 'string' },
      },
    },
  })
  @ApiBadRequestResponse({ ...ERROR_RESPONSE, description: 'VALIDATION_FAILED, with field codes.' })
  @ApiPayloadTooLargeResponse({ ...ERROR_RESPONSE, description: 'PAYLOAD_TOO_LARGE.' })
  @ApiConflictResponse({ ...ERROR_RESPONSE, description: 'EMAIL_ALREADY_EXISTS.' })
  @ApiForbiddenResponse({ ...ERROR_RESPONSE, description: 'FORBIDDEN_ORIGIN.' })
  @ApiTooManyRequestsResponse({ ...ERROR_RESPONSE, description: 'RATE_LIMITED.' })
  @ApiInternalServerErrorResponse({ ...ERROR_RESPONSE, description: 'INTERNAL_ERROR.' })
  @ApiHeader({
    name: 'Origin',
    required: true,
    example: 'http://localhost:5173',
    description: 'Must exactly match an origin in the backend CORS_ORIGINS allowlist.',
  })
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
  // See signUp: the budget lives in AuthModule; this names the signin bucket and
  // skips the signup bucket, so each route keeps its own 5 req / 60 s budget.
  @Throttle({ signin: {} })
  @SkipThrottle({ signup: true })
  @ApiOkResponse({
    type: AuthResponseDto,
    description: 'Signed in and sets the HttpOnly, SameSite=Strict, Path=/ session cookie.',
    headers: {
      'Set-Cookie': {
        description: 'Host-only session cookie. Remember me adds a persistent Expires attribute.',
        schema: { type: 'string' },
      },
    },
  })
  @ApiBadRequestResponse({ ...ERROR_RESPONSE, description: 'VALIDATION_FAILED.' })
  @ApiPayloadTooLargeResponse({ ...ERROR_RESPONSE, description: 'PAYLOAD_TOO_LARGE.' })
  @ApiUnauthorizedResponse({
    ...ERROR_RESPONSE,
    description: 'INVALID_CREDENTIALS (always generic).',
  })
  @ApiForbiddenResponse({ ...ERROR_RESPONSE, description: 'FORBIDDEN_ORIGIN.' })
  @ApiTooManyRequestsResponse({ ...ERROR_RESPONSE, description: 'RATE_LIMITED.' })
  @ApiInternalServerErrorResponse({ ...ERROR_RESPONSE, description: 'INTERNAL_ERROR.' })
  @ApiHeader({
    name: 'Origin',
    required: true,
    example: 'http://localhost:5173',
    description: 'Must exactly match an origin in the backend CORS_ORIGINS allowlist.',
  })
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
  @ApiNoContentResponse({
    description:
      'Session revoked and the HttpOnly, SameSite=Strict, Path=/ session cookie is cleared.',
    headers: {
      'Set-Cookie': {
        description: 'Expired Set-Cookie value using the same cookie name and attributes.',
        schema: { type: 'string' },
      },
    },
  })
  @ApiForbiddenResponse({ ...ERROR_RESPONSE, description: 'FORBIDDEN_ORIGIN.' })
  @ApiInternalServerErrorResponse({ ...ERROR_RESPONSE, description: 'INTERNAL_ERROR.' })
  @ApiHeader({
    name: 'Origin',
    required: true,
    example: 'http://localhost:5173',
    description: 'Must exactly match an origin in the backend CORS_ORIGINS allowlist.',
  })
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
  @ApiOkResponse({
    type: AuthResponseDto,
    description:
      'Returns the current authenticated user for the valid session cookie. ' +
      'The session is re-validated on every call: expired sessions and sessions whose user ' +
      'no longer exists are rejected with 401 UNAUTHENTICATED, never with a user payload.',
  })
  @ApiUnauthorizedResponse({ ...ERROR_RESPONSE, description: 'UNAUTHENTICATED.' })
  @ApiInternalServerErrorResponse({ ...ERROR_RESPONSE, description: 'INTERNAL_ERROR.' })
  me(@CurrentUser() user: AuthenticatedUser): AuthResponseDto {
    return { user: toUserResponse(user) };
  }
}
