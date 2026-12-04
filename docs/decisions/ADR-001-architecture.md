# ADR-001: Architecture — modular monolith with pragmatic Clean Architecture

- Status: Accepted
- Date: 2026-12-04

## Context

The task is a single authentication module (sign up, sign in, one protected endpoint) that must be
production-ready, maintainable and built in hours. Evaluation weighs code quality, modularity and
judgement, and the engineering standards forbid unjustified abstractions.

## Problem

How to structure the backend and frontend so business rules are testable without a database or
HTTP, without paying for abstractions that have no real extension point.

## Options considered

1. Plain NestJS (controller → service → Mongoose model). Fastest, but business rules end up coupled
   to Mongoose and HTTP; hard to unit-test timeouts and credential rules.
2. Full Clean Architecture/DDD with CQRS, events, value objects everywhere. Over-engineered here.
3. Modular monolith, four layers (presentation, application, domain, infrastructure) with ports only
   at real boundaries.

## Decision

Option 3. Backend layout per module: `domain/`, `application/` (use cases + ports),
`infrastructure/` (Mongoose repositories, Argon2id hasher, token generator, clock),
`presentation/` (controllers, DTOs, guard, exception filter).

Repository contracts (`UserRepository`, `SessionRepository`) live in the domain layer, as the
engineering standards place them there. Application ports (`PasswordHasher`,
`SessionTokenGenerator`, `Clock`) live in `application/ports`. Each exists because it has a real
second implementation (production vs. in-memory test double). `Clock` makes idle/absolute
timeouts testable without sleeping.

Use cases are plain TypeScript classes with constructor injection; NestJS wiring happens only in
the presentation/module layer through factory providers, so domain and application stay
framework-free. Use cases: `SignUp`, `SignIn`, `SignOut`, `AuthenticateSession` (the guard's
decision, also used by `GET /auth/me`).

Frontend: feature-based (`features/authentication`, `shared`, `app`), server state via TanStack
Query, no Redux.

## Advantages

- Use cases are unit-testable with in-memory fakes.
- Mongoose never leaks past `infrastructure/`; persistence documents are mapped to entities.
- Swapping hashing parameters or storage touches one layer.

## Disadvantages

- More files and mapping code than plain NestJS.
- Five contracts is the upper bound for a module this small; discipline is needed to not add more.

## Consequences

- Domain and application code import nothing from NestJS, Mongoose or Express.
- Errors are layered: domain (policy violations), application (`EmailAlreadyExists`,
  `InvalidCredentials`, `SessionExpired`), presentation (validation, throttling, unauthenticated).
  Only the presentation layer knows HTTP status codes.
- No microservices, CQRS, Redis or event bus (standards section 25).
