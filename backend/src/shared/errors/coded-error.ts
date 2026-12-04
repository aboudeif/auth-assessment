import type { ErrorCode } from './error-codes';

/** Base for errors that carry a stable code. Knows nothing about HTTP. */
export abstract class CodedError extends Error {
  protected constructor(
    readonly code: ErrorCode,
    options?: ErrorOptions,
  ) {
    super(code, options);
    this.name = new.target.name;
  }
}
