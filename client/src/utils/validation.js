import { z } from 'zod';
import { STATUSES } from '../constants';
import { todayInputValue } from './date';

// Mirrors the server rules (server/src/validation/applicationSchemas.js) so most mistakes
// are caught before a request is sent. The server stays the source of truth.

const requiredText = (label) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(100, `${label} must be at most 100 characters`);

const isHttpUrl = (value) => {
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
};

const formSchema = z.object({
  company: requiredText('Company'),
  role: requiredText('Role'),
  status: z.enum(STATUSES, { error: 'Choose a status' }),
  appliedDate: z
    .string()
    .refine((v) => !v || !Number.isNaN(Date.parse(v)), 'Applied date must be a valid date')
    .refine((v) => !v || v <= todayInputValue(), 'Applied date cannot be in the future'),
  location: z.string().trim(),
  jobUrl: z
    .string()
    .trim()
    .refine((v) => !v || isHttpUrl(v), 'Job URL must be a valid http(s) URL'),
  salary: z
    .string()
    .trim()
    .refine((v) => !v || Number.isFinite(Number(v)), 'Salary must be a number')
    .refine((v) => !v || Number(v) >= 0, 'Salary cannot be negative'),
  notes: z.string().max(2000, 'Notes must be at most 2000 characters'),
});

export const EMPTY_FORM = {
  company: '',
  role: '',
  status: 'applied',
  appliedDate: '',
  location: '',
  jobUrl: '',
  salary: '',
  notes: '',
};

// Returns { field: message } for the first problem in each field; {} when valid.
export function validateApplication(values) {
  const result = formSchema.safeParse(values);
  if (result.success) return {};
  const errors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (!errors[field]) errors[field] = issue.message;
  }
  return errors;
}

// Form strings -> API payload: trimmed, blanks left out, salary as a number.
export function toPayload(values) {
  const payload = {};
  for (const [key, raw] of Object.entries(values)) {
    const value = typeof raw === 'string' ? raw.trim() : raw;
    if (value === '' || value === undefined) continue;
    payload[key] = key === 'salary' ? Number(value) : value;
  }
  return payload;
}
