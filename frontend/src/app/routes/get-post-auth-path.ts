function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Post-auth destinations an authenticated user may be sent back to. Only protected
 * routes belong here: guest-only routes (/signin, /signup) would bounce straight back
 * to /welcome, and unknown paths would land on the not-found page. Add future
 * protected routes to this list when they exist.
 */
const POST_AUTH_PATH_ALLOWLIST: readonly string[] = ['/welcome'];

export function getPostAuthPath(state: unknown): string {
  if (!isRecord(state)) return '/welcome';
  const from = state.from;
  if (!isRecord(from)) return '/welcome';

  const pathname = from.pathname;
  if (typeof pathname !== 'string' || !POST_AUTH_PATH_ALLOWLIST.includes(pathname)) {
    return '/welcome';
  }

  const search = typeof from.search === 'string' ? from.search : '';
  const hash = typeof from.hash === 'string' ? from.hash : '';
  return `${pathname}${search}${hash}`;
}
