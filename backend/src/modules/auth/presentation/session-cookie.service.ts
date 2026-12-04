import type { CookieOptions, Request, Response } from 'express';

import type { AppConfig } from '../../../config/app-config';
import type { IssuedSession } from '../application/session-issuer';

const COOKIE_PATH = '/';

/** The only place that knows how the session cookie looks (ADR-003). */
export class SessionCookieService {
  constructor(private readonly settings: AppConfig['cookie']) {}

  /** Normal sessions are browser-session cookies; "remember me" persists until the absolute limit. */
  set(response: Response, session: IssuedSession): void {
    const options: CookieOptions = session.rememberMe
      ? { ...this.baseOptions(), expires: session.absoluteExpiresAt }
      : this.baseOptions();
    response.cookie(this.settings.name, session.token, options);
  }

  /** Must use the same name, path and flags the cookie was set with. */
  clear(response: Response): void {
    response.clearCookie(this.settings.name, this.baseOptions());
  }

  read(request: Request): string | undefined {
    const value: unknown = request.cookies?.[this.settings.name];
    return typeof value === 'string' && value.length > 0 ? value : undefined;
  }

  private baseOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.settings.secure,
      sameSite: 'strict',
      path: COOKIE_PATH,
    };
  }
}
