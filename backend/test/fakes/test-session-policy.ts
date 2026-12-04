import type { SessionPolicyConfig } from '../../src/modules/auth/domain/session-policy';

export const MINUTE_MS = 60_000;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

export const TEST_SESSION_POLICY: SessionPolicyConfig = {
  normal: { idleMs: 30 * MINUTE_MS, absoluteMs: 8 * HOUR_MS },
  remembered: { idleMs: 7 * DAY_MS, absoluteMs: 30 * DAY_MS },
  touchIntervalMs: MINUTE_MS,
};
