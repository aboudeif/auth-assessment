# ADR-002: API versioning and application versioning

- Status: Accepted
- Date: 2026-12-04

## Context

Public endpoints are a contract with the frontend and any external client (Postman, future apps).

## Problem

How to evolve the API without silently breaking clients, and how to version releases.

## Options considered

1. URI versioning (`/api/v1/...`).
2. Header or media-type versioning.
3. No versioning.

## Decision

URI versioning through NestJS `enableVersioning({ type: VersioningType.URI })`, default `v1`.
Application releases follow SemVer 2.0.0, recorded in `package.json`, `CHANGELOG.md` and git tags
(`v1.0.0`). Frontend and backend are released together with one version.
Internal classes and services are never versioned; only public API contracts.

## Advantages

- Visible in URLs, logs, Swagger and Postman.
- Trivial to document and to test.

## Disadvantages

- URLs change on a major bump; mitigated by keeping `v1` stable within its lifetime.

## Consequences

- Breaking changes require `/v2` and a documented deprecation note in `CHANGELOG.md`.
- Dependencies are locked via `package-lock.json`; CI uses `npm ci`.
