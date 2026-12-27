// Rules report codes, not sentences. The UI turns them into text.

export const FIELD_ERROR_CODES = [
  'required',
  'too-long',
  'invalid-value',
  'invalid-date',
  'future-date',
  'too-old-date',
  'invalid-age',
  'invalid-microchip',
  'negative',
  'not-positive',
  'too-many-decimals',
  'insufficient-stock',
  'duplicate-name',
  'unit-locked',
  'invalid-email',
] as const;
export type FieldErrorCode = (typeof FIELD_ERROR_CODES)[number];

export interface FieldError {
  code: FieldErrorCode;
  /** `too-long`: the limit. `insufficient-stock`: the amount available. */
  limit?: number;
}

export type FieldErrors = Record<string, FieldError>;

/** The input is wrong. `fields` says which fields and why. */
export class ValidationError extends Error {
  readonly fields: FieldErrors;

  constructor(fields: FieldErrors) {
    super(`Invalid fields: ${Object.keys(fields).join(', ')}`);
    this.name = 'ValidationError';
    this.fields = fields;
  }
}

export type DomainErrorCode =
  | 'not-found'
  | 'record-closed'
  /** Someone else edited the record after this user opened it. */
  | 'stale'
  /** The record is no longer in the state this action would undo. */
  | 'cannot-undo'
  /** There is no invitation for this email address, or it has expired. */
  | 'no-invite'
  /** A shelter must keep at least one administrator. */
  | 'last-admin';

/** The input is fine, but the record's current state does not allow the action. */
export class DomainError extends Error {
  readonly code: DomainErrorCode;

  constructor(code: DomainErrorCode) {
    super(code);
    this.name = 'DomainError';
    this.code = code;
  }
}
