// Shapes and limits of everything users submit. The server parses untrusted data
// with these. Checks that need today's date or the stored record live in the rules.

import { z } from 'zod';
import { isValidIsoDate } from './dates';
import {
  FIELD_ERROR_CODES,
  ValidationError,
  type FieldError,
  type FieldErrorCode,
  type FieldErrors,
} from './errors';
import { cleanText, emailKey, roundQuantity } from './text';
import {
  ADOPTION_VALUES,
  CARE_STATUS_VALUES,
  CARE_TYPE_VALUES,
  CLOSE_REASON_VALUES,
  EAR_VALUES,
  HEALTH_VALUES,
  MARKING_VALUES,
  MOVEMENT_VALUES,
  ROLE_VALUES,
  SEX_VALUES,
  SPECIES_VALUES,
  STOCK_CATEGORY_VALUES,
  STOCK_UNIT_VALUES,
  YES_NO_UNKNOWN_VALUES,
} from './types';

/** Zod messages carry our error codes; the parameter type catches typos. */
const code = (value: FieldErrorCode) => ({ error: value });

const shortText = (max: number) =>
  z
    .string()
    .transform(cleanText)
    .pipe(z.string().max(max, code('too-long')));
const requiredText = (max: number) =>
  z
    .string()
    .transform(cleanText)
    .pipe(z.string().min(1, code('required')).max(max, code('too-long')));
/** Keeps line breaks. */
const longText = (max: number) => z.string().trim().max(max, code('too-long'));
const isoDate = z.string().refine(isValidIsoDate, code('invalid-date'));
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const quantity = z
  .number(code('not-positive'))
  .positive(code('not-positive'))
  .refine((n) => roundQuantity(n) === n, code('too-many-decimals'));

export const animalDetailsSchema = z.object({
  name: requiredText(40),
  species: z.enum(SPECIES_VALUES),
  sex: z.enum(SEX_VALUES),
  estimatedBirth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, code('invalid-age')),
  intakeDate: isoDate,
  location: shortText(40),
  microchip: z
    .string()
    .transform((s) => s.replace(/\s/g, ''))
    .pipe(z.string().regex(/^(\d{15})?$/, code('invalid-microchip'))),
  sterilized: z.enum(YES_NO_UNKNOWN_VALUES),
  healthStatus: z.enum(HEALTH_VALUES),
  notes: longText(2000),
  art: z.object({
    coat: color,
    accent: color,
    muzzle: color,
    bg: color,
    ears: z.enum(EAR_VALUES),
    marking: z.enum(MARKING_VALUES),
  }),
  photo: z.string().optional(),
});
export type AnimalDetailsInput = z.input<typeof animalDetailsSchema>;

/** A new animal cannot start out adopted. Later changes go through `setAdoptionStatus`. */
export const newAnimalSchema = animalDetailsSchema.extend({
  adoptionStatus: z.enum(ADOPTION_VALUES).exclude(['adopted']),
});
export type NewAnimalInput = z.input<typeof newAnimalSchema>;

export const adoptionChangeSchema = z.object({
  status: z.enum(ADOPTION_VALUES),
  note: shortText(500),
});
export type AdoptionChangeInput = z.input<typeof adoptionChangeSchema>;

export const adoptionRevertSchema = z.object({
  previous: z.enum(ADOPTION_VALUES),
  current: z.enum(ADOPTION_VALUES),
});
export type AdoptionRevertInput = z.input<typeof adoptionRevertSchema>;

export const closeAnimalSchema = z.object({
  reason: z.enum(CLOSE_REASON_VALUES),
  date: isoDate,
  note: shortText(300),
});
export type CloseAnimalInput = z.input<typeof closeAnimalSchema>;

export const careSchema = z.object({
  type: z.enum(CARE_TYPE_VALUES),
  title: requiredText(80),
  date: isoDate,
  status: z.enum(CARE_STATUS_VALUES),
  notes: longText(2000),
});
export type CareInput = z.input<typeof careSchema>;

export const stockItemSchema = z.object({
  name: requiredText(60),
  category: z.enum(STOCK_CATEGORY_VALUES),
  unit: z.enum(STOCK_UNIT_VALUES),
  minLevel: z.number(code('negative')).min(0, code('negative')).transform(roundQuantity),
});
export type StockItemInput = z.input<typeof stockItemSchema>;

export const newStockItemSchema = stockItemSchema.extend({
  initialQuantity: z
    .number(code('negative'))
    .min(0, code('negative'))
    .refine((n) => roundQuantity(n) === n, code('too-many-decimals')),
});
export type NewStockItemInput = z.input<typeof newStockItemSchema>;

export const movementSchema = z.object({
  type: z.enum(MOVEMENT_VALUES),
  quantity,
  date: isoDate,
  note: shortText(120),
});
export type MovementInput = z.input<typeof movementSchema>;

export const inviteSchema = z.object({
  email: z
    .string()
    .transform(emailKey)
    .pipe(z.email(code('invalid-email')).max(254)),
  role: z.enum(ROLE_VALUES),
});
export type InviteInput = z.input<typeof inviteSchema>;

export const roleSchema = z.object({ role: z.enum(ROLE_VALUES) });
export type RoleInput = z.input<typeof roleSchema>;

const isFieldErrorCode = (value: string): value is FieldErrorCode =>
  (FIELD_ERROR_CODES as readonly string[]).includes(value);

/**
 * Parses `input`, or throws one ValidationError listing every problem. Input may
 * come straight from the network, so `rules` sees only the fields that are valid.
 */
export function parseInput<T extends z.ZodRawShape>(
  schema: z.ZodObject<T>,
  input: unknown,
  rules: (valid: Partial<z.output<z.ZodObject<T>>>) => FieldErrors = () => ({}),
): z.output<z.ZodObject<T>> {
  const errors: FieldErrors = {};
  const source = z.record(z.string(), z.unknown()).safeParse(input).data ?? {};
  const valid: Record<string, unknown> = {};
  for (const [field, fieldSchema] of Object.entries(schema.shape)) {
    const result = z.safeParse(fieldSchema, source[field]);
    if (!result.success) errors[field] = fieldError(result.error.issues[0]);
    else if (result.data !== undefined) valid[field] = result.data;
  }
  // Each field was parsed with its own schema, so the types hold.
  const all = { ...rules(valid as Partial<z.output<z.ZodObject<T>>>), ...errors };
  if (Object.keys(all).length > 0) throw new ValidationError(all);
  return valid as z.output<z.ZodObject<T>>;
}

function fieldError(issue: z.core.$ZodIssue): FieldError {
  if (issue.path.length > 0 || !isFieldErrorCode(issue.message)) return { code: 'invalid-value' };
  if (issue.message === 'too-long' && issue.code === 'too_big') {
    return { code: 'too-long', limit: Number(issue.maximum) };
  }
  return { code: issue.message };
}
