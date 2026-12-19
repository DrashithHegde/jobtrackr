const { z } = require('zod');
const { STATUSES, SORT_OPTIONS } = require('../constants');
const { isNotInFuture } = require('../utils/isNotInFuture');

// Forms send "" for blank optional inputs; treat that the same as "not provided".
const blankToUndefined = (value) =>
  value === '' || value === null ? undefined : typeof value === 'string' ? value.trim() : value;

const optional = (schema) => z.preprocess(blankToUndefined, schema.optional());

const requiredText = (label) =>
  z
    .string({
      error: (issue) =>
        issue.input === undefined ? `${label} is required` : `${label} must be text`,
    })
    .trim()
    .min(1, `${label} is required`)
    .max(100, `${label} must be at most 100 characters`);

const statusEnum = z.enum(STATUSES, {
  error: `Status must be one of: ${STATUSES.join(', ')}`,
});

const applicationBody = z.object({
  company: requiredText('Company'),
  role: requiredText('Role'),
  status: optional(statusEnum),
  appliedDate: optional(
    z.coerce
      .date({ error: 'Applied date must be a valid date' })
      .refine((date) => isNotInFuture(date), 'Applied date cannot be in the future'),
  ),
  location: optional(z.string({ error: 'Location must be text' })),
  jobUrl: optional(z.url({ protocol: /^https?$/, error: 'Job URL must be a valid http(s) URL' })),
  salary: optional(
    z.coerce.number({ error: 'Salary must be a number' }).min(0, 'Salary cannot be negative'),
  ),
  notes: optional(
    z.string({ error: 'Notes must be text' }).max(2000, 'Notes must be at most 2000 characters'),
  ),
});

const statusBody = z.object({ status: statusEnum });

// Unknown status/sort values are rejected (400) instead of being passed to Mongo.
const listQuery = z.object({
  status: optional(statusEnum),
  search: optional(z.string({ error: 'Search must be text' }).max(100, 'Search is too long')),
  sort: optional(
    z.enum(Object.keys(SORT_OPTIONS), {
      error: `Sort must be one of: ${Object.keys(SORT_OPTIONS).join(', ')}`,
    }),
  ),
});

module.exports = { applicationBody, statusBody, listQuery };
