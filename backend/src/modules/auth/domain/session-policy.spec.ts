import {
  DAY_MS,
  HOUR_MS,
  MINUTE_MS,
  TEST_SESSION_POLICY,
} from '../../../../test/fakes/test-session-policy';
import type { Session } from './session.entity';
import {
  createSessionWindow,
  evaluateSession,
  isTouchDue,
  lifetimeFor,
  slideSessionExpiry,
} from './session-policy';

const START = new Date('2026-01-01T00:00:00.000Z');
const at = (offsetMs: number): Date => new Date(START.getTime() + offsetMs);

function buildSession(overrides: Partial<Session> = {}): Session {
  const window = createSessionWindow(START, TEST_SESSION_POLICY.normal);
  return {
    id: 's1',
    userId: 'u1',
    tokenHash: 'h',
    createdAt: START,
    lastActivityAt: START,
    rememberMe: false,
    ...window,
    ...overrides,
  };
}

describe('session policy', () => {
  it('uses the remembered lifetime only when rememberMe is set', () => {
    expect(lifetimeFor(false, TEST_SESSION_POLICY)).toBe(TEST_SESSION_POLICY.normal);
    expect(lifetimeFor(true, TEST_SESSION_POLICY)).toBe(TEST_SESSION_POLICY.remembered);
  });

  it('starts with idle expiry and the absolute limit', () => {
    const window = createSessionWindow(START, TEST_SESSION_POLICY.normal);
    expect(window.expiresAt).toEqual(at(30 * MINUTE_MS));
    expect(window.absoluteExpiresAt).toEqual(at(8 * HOUR_MS));
  });

  it('is active before expiry and idle-expired exactly at expiry', () => {
    const session = buildSession();
    expect(evaluateSession(session, at(30 * MINUTE_MS - 1))).toBe('active');
    expect(evaluateSession(session, at(30 * MINUTE_MS))).toBe('idle_expired');
  });

  it('reports absolute expiry even when the idle window was extended', () => {
    const session = buildSession({ expiresAt: at(8 * HOUR_MS) });
    expect(evaluateSession(session, at(8 * HOUR_MS))).toBe('absolute_expired');
  });

  it('slides the idle expiry but never past the absolute limit', () => {
    const session = buildSession();
    const lifetime = TEST_SESSION_POLICY.normal;
    expect(slideSessionExpiry(session, at(HOUR_MS), lifetime)).toEqual(
      at(HOUR_MS + 30 * MINUTE_MS),
    );
    expect(slideSessionExpiry(session, at(8 * HOUR_MS - MINUTE_MS), lifetime)).toEqual(
      at(8 * HOUR_MS),
    );
  });

  it('allows a remembered session to outlive a normal one', () => {
    const window = createSessionWindow(START, TEST_SESSION_POLICY.remembered);
    expect(window.absoluteExpiresAt).toEqual(at(30 * DAY_MS));
  });

  it('touches only after the configured interval', () => {
    const session = buildSession();
    expect(isTouchDue(session, at(MINUTE_MS - 1), MINUTE_MS)).toBe(false);
    expect(isTouchDue(session, at(MINUTE_MS), MINUTE_MS)).toBe(true);
  });
});
