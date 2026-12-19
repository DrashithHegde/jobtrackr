import { describe, it, expect } from 'vitest';

const { dbNameFromUri, assertSafeTestUri } = require('./testDb');

function errorMessageOf(fn) {
  try {
    fn();
  } catch (err) {
    return err.message;
  }
  return null;
}

// Guards the Atlas test mode: tests wipe data, so only "jobtrackr_test" is allowed.
describe('test database guard', () => {
  it('reads the database name from mongodb and mongodb+srv URIs', () => {
    expect(dbNameFromUri('mongodb+srv://u:p@cluster.example.net/jobtrackr_test?w=majority')).toBe(
      'jobtrackr_test',
    );
    expect(dbNameFromUri('mongodb://h1:27017,h2:27017/jobtrackr_test')).toBe('jobtrackr_test');
    expect(dbNameFromUri('mongodb://localhost:27017')).toBe('');
  });

  it('accepts only the jobtrackr_test database', () => {
    expect(() => assertSafeTestUri('mongodb+srv://u:p@c.example.net/jobtrackr_test')).not.toThrow();
    expect(() => assertSafeTestUri('mongodb+srv://u:p@c.example.net/jobtrackr')).toThrow(
      /must use database "jobtrackr_test" \(found "jobtrackr"\)/,
    );
    expect(() => assertSafeTestUri('mongodb://localhost:27017')).toThrow(/found "none"/);
  });

  it('never includes credentials in the error message', () => {
    const message = errorMessageOf(() =>
      assertSafeTestUri('mongodb+srv://alice:s3cret@c.example.net/prod'),
    );
    expect(message).toMatch(/found "prod"/);
    expect(message).not.toContain('s3cret');
    expect(message).not.toContain('alice');
  });
});
