import type { Session } from './session.entity';

export interface SessionLifetime {
  readonly idleMs: number;
  readonly absoluteMs: number;
}

export interface SessionPolicyConfig {
  readonly normal: SessionLifetime;
  readonly remembered: SessionLifetime;
  /** Minimum gap between persisted activity updates. */
  readonly touchIntervalMs: number;
}

export type SessionStatus = 'active' | 'idle_expired' | 'absolute_expired';

export interface SessionWindow {
  readonly expiresAt: Date;
  readonly absoluteExpiresAt: Date;
}

export function lifetimeFor(rememberMe: boolean, policy: SessionPolicyConfig): SessionLifetime {
  return rememberMe ? policy.remembered : policy.normal;
}

export function createSessionWindow(now: Date, lifetime: SessionLifetime): SessionWindow {
  const absoluteExpiresAt = new Date(now.getTime() + lifetime.absoluteMs);
  const idleExpiresAt = new Date(now.getTime() + lifetime.idleMs);
  return { expiresAt: earliest(idleExpiresAt, absoluteExpiresAt), absoluteExpiresAt };
}

/** New effective expiry after activity at `now`, never beyond the absolute limit. */
export function slideSessionExpiry(session: Session, now: Date, lifetime: SessionLifetime): Date {
  const idleExpiresAt = new Date(now.getTime() + lifetime.idleMs);
  return earliest(idleExpiresAt, session.absoluteExpiresAt);
}

export function evaluateSession(session: Session, now: Date): SessionStatus {
  if (now.getTime() >= session.absoluteExpiresAt.getTime()) return 'absolute_expired';
  if (now.getTime() >= session.expiresAt.getTime()) return 'idle_expired';
  return 'active';
}

export function isTouchDue(session: Session, now: Date, touchIntervalMs: number): boolean {
  return now.getTime() - session.lastActivityAt.getTime() >= touchIntervalMs;
}

function earliest(first: Date, second: Date): Date {
  return first.getTime() <= second.getTime() ? first : second;
}
