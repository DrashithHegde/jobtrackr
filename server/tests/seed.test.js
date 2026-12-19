import { describe, it, expect, beforeAll, afterAll } from 'vitest';

const mongoose = require('mongoose');
const Application = require('../src/models/Application');
const { STATUSES } = require('../src/constants');
const { connectTestDb, isConnected } = require('./testDb');
const { DEMO_APPLICATIONS, seedDatabase, assertSafeSeedUri } = require('../scripts/seed');

let testDb;

beforeAll(async () => {
  testDb = await connectTestDb();
}, 120000);

afterAll(async () => {
  if (isConnected()) {
    await Application.deleteMany({});
    await mongoose.disconnect();
  }
  if (testDb) await testDb.stop();
});

describe('seed script', () => {
  it('replaces existing data with the demo set covering every status', async () => {
    await Application.create({ company: 'Old', role: 'Stale' });

    const { total, counts } = await seedDatabase();

    expect(total).toBe(DEMO_APPLICATIONS.length);
    expect(await Application.countDocuments()).toBe(DEMO_APPLICATIONS.length);
    expect(await Application.exists({ company: 'Old' })).toBeNull();
    for (const status of STATUSES) expect(counts[status]).toBeGreaterThan(0);
  });

  it('never uses a future applied date', () => {
    for (const { appliedDate } of DEMO_APPLICATIONS) {
      if (appliedDate) expect(appliedDate.getTime()).toBeLessThanOrEqual(Date.now());
    }
  });

  it('only seeds the jobtrackr or jobtrackr_test databases', () => {
    expect(() => assertSafeSeedUri('mongodb://localhost:27017/jobtrackr')).not.toThrow();
    expect(() => assertSafeSeedUri('mongodb+srv://u:p@c.example.net/jobtrackr_test')).not.toThrow();
    expect(() => assertSafeSeedUri('mongodb+srv://u:secret@c.example.net/production')).toThrow(
      /found "production"/,
    );
    expect(() => assertSafeSeedUri('mongodb+srv://u:p@c.example.net/?retryWrites=true')).toThrow(
      /found "none"/,
    );
  });

  it('gives a separate message for each kind of bad MONGODB_URI', () => {
    expect(() => assertSafeSeedUri(undefined)).toThrow(/MONGODB_URI is not set/);
    expect(() => assertSafeSeedUri('   ')).toThrow(/MONGODB_URI is not set/);

    // The placeholder from server/.env.example and a pasted Atlas string.
    for (const uri of [
      '<your-mongodb-uri>',
      'mongodb+srv://user:<db_password>@c.example.net/jobtrackr',
    ]) {
      expect(() => assertSafeSeedUri(uri)).toThrow(/still contains a <placeholder>/);
      expect(() => assertSafeSeedUri(uri)).not.toThrow(/is not set/);
    }
  });

  it('does not leak credentials in the refusal message', () => {
    let message = '';
    try {
      assertSafeSeedUri('mongodb+srv://alice:s3cret@c.example.net/production');
    } catch (err) {
      message = err.message;
    }
    expect(message).not.toContain('s3cret');
    expect(message).not.toContain('alice');
  });
});
