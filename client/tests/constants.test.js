import { createRequire } from 'node:module';
import { describe, it, expect } from 'vitest';
import { DEFAULT_SORT, SORT_OPTIONS, STATUSES, STATUS_LABELS } from '../src/constants';
import { FORM_FIELDS } from '../src/components/ApplicationForm';
import { EMPTY_FORM } from '../src/utils/validation';

// The client keeps its own copies of these lists. This test fails if one side changes and the
// other doesn't. The server is CommonJS, so it is loaded with require.
const require = createRequire(import.meta.url);
const server = require('../../server/src/constants.js');

describe('client constants match the server', () => {
  it('has the same statuses, in the same order, each with a label', () => {
    expect(STATUSES).toEqual(server.STATUSES);
    expect(Object.keys(STATUS_LABELS).sort()).toEqual([...server.STATUSES].sort());
  });

  it('offers exactly the sort options the server accepts, with the same default', () => {
    expect(SORT_OPTIONS.map((option) => option.value).sort()).toEqual(
      Object.keys(server.SORT_OPTIONS).sort(),
    );
    expect(DEFAULT_SORT).toBe(server.DEFAULT_SORT);
  });

  it('has a form input for every editable field, and no others', () => {
    expect([...FORM_FIELDS].sort()).toEqual([...server.EDITABLE_FIELDS].sort());
    expect(Object.keys(EMPTY_FORM).sort()).toEqual([...server.EDITABLE_FIELDS].sort());
  });
});
