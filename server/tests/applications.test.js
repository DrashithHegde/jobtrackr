import { describe, it, expect, beforeAll, beforeEach, afterAll, afterEach } from 'vitest';

// The app and its dependencies load through Node's own require (CommonJS), not Vite's transform.
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const Application = require('../src/models/Application');
const { connectTestDb, isConnected } = require('./testDb');

let testDb;

// MongoMemoryServer by default; Atlas if MONGODB_URI_TEST is set in server/.env.test.
beforeAll(async () => {
  testDb = await connectTestDb();
}, 120000); // the first run downloads a MongoDB binary

afterEach(async () => {
  if (isConnected()) await Application.deleteMany({});
});

// Close both the connection and the server so the test process exits cleanly.
afterAll(async () => {
  if (isConnected()) await mongoose.disconnect();
  if (testDb) await testDb.stop();
});

const validApplication = {
  company: 'Acme Corp',
  role: 'Frontend Developer',
  status: 'applied',
  appliedDate: '2026-11-01',
  location: 'Remote',
  jobUrl: 'https://acme.example/jobs/1',
  salary: 90000,
  notes: 'Referred by a friend',
};

const fieldsIn = (res) => (res.body.error.details || []).map((d) => d.field);

function expectErrorShape(res, status) {
  expect(res.status).toBe(status);
  expect(res.body).toEqual({ error: expect.objectContaining({ message: expect.any(String) }) });
}

async function seed() {
  return Application.create([
    {
      company: 'Acme Corp',
      role: 'Frontend Developer',
      status: 'applied',
      appliedDate: '2026-10-01',
    },
    { company: 'Globex', role: 'C++ Engineer', status: 'interview', appliedDate: '2026-11-15' },
    { company: 'Initech', role: 'C Developer', status: 'interview', appliedDate: '2026-09-20' },
    { company: 'Umbrella', role: 'Backend Developer', status: 'offer', appliedDate: '2026-08-05' },
  ]);
}

describe('GET /api/health', () => {
  it('returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('ok');
  });
});

describe('POST /api/applications', () => {
  it('creates an application with valid data', async () => {
    const res = await request(app).post('/api/applications').send(validApplication);

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      company: 'Acme Corp',
      role: 'Frontend Developer',
      status: 'applied',
      salary: 90000,
    });
    expect(res.body.data._id).toBeDefined();
    expect(res.body.data.createdAt).toBeDefined();

    // The document really is in the database, not just echoed back.
    const saved = await Application.findById(res.body.data._id).lean();
    expect(saved).toMatchObject({
      company: 'Acme Corp',
      role: 'Frontend Developer',
      status: 'applied',
      location: 'Remote',
      jobUrl: 'https://acme.example/jobs/1',
      salary: 90000,
      notes: 'Referred by a friend',
    });
    expect(saved.appliedDate.toISOString()).toBe('2026-11-01T00:00:00.000Z');
  });

  it('defaults status to "applied" and trims strings', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send({ company: '  Acme  ', role: ' Dev ' });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ company: 'Acme', role: 'Dev', status: 'applied' });
  });

  it('returns 400 with field names when required fields are missing', async () => {
    const res = await request(app).post('/api/applications').send({});

    expectErrorShape(res, 400);
    expect(res.body.error.message).toBe('Validation failed');
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([
        { field: 'company', message: 'Company is required' },
        { field: 'role', message: 'Role is required' },
      ]),
    );
    expect(await Application.countDocuments()).toBe(0);
  });

  it('returns 400 naming each invalid field', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send({
        company: 'a'.repeat(101),
        role: 'Dev',
        status: 'ghosted',
        appliedDate: '2999-01-01',
        jobUrl: 'not a url',
        salary: -5,
        notes: 'x'.repeat(2001),
      });

    expectErrorShape(res, 400);
    expect(fieldsIn(res).sort()).toEqual(
      ['appliedDate', 'company', 'jobUrl', 'notes', 'salary', 'status'].sort(),
    );
  });

  it("accepts today's date for a user ahead of UTC", async () => {
    // The calendar date it already is in UTC+10, which can be "tomorrow" in UTC.
    const todayAheadOfUtc = new Date(Date.now() + 10 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const res = await request(app)
      .post('/api/applications')
      .send({ company: 'Acme', role: 'Dev', appliedDate: todayAheadOfUtc });

    expect(res.status).toBe(201);
  });

  it('rejects an applied date two days in the future', async () => {
    const twoDaysAhead = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const res = await request(app)
      .post('/api/applications')
      .send({ company: 'Acme', role: 'Dev', appliedDate: twoDaysAhead });

    expectErrorShape(res, 400);
    expect(res.body.error.details).toEqual([
      { field: 'appliedDate', message: 'Applied date cannot be in the future' },
    ]);
  });

  it('ignores fields that are not part of the model', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send({ ...validApplication, createdAt: '2000-01-01', isAdmin: true });

    expect(res.status).toBe(201);
    expect(res.body.data.isAdmin).toBeUndefined();
    expect(new Date(res.body.data.createdAt).getFullYear()).not.toBe(2000);
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/applications')
      .set('Content-Type', 'application/json')
      .send('{"company": ');

    expectErrorShape(res, 400);
  });
});

describe('GET /api/applications', () => {
  beforeEach(seed);

  it('lists all applications', async () => {
    const res = await request(app).get('/api/applications');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(4);
  });

  it('filters by status', async () => {
    const res = await request(app).get('/api/applications?status=interview');
    expect(res.status).toBe(200);
    expect(res.body.data.map((a) => a.company).sort()).toEqual(['Globex', 'Initech']);
  });

  it('searches company and role case-insensitively', async () => {
    const byCompany = await request(app).get('/api/applications?search=acme');
    expect(byCompany.body.data.map((a) => a.company)).toEqual(['Acme Corp']);

    const byRole = await request(app).get('/api/applications?search=backend');
    expect(byRole.body.data.map((a) => a.company)).toEqual(['Umbrella']);
  });

  it('treats regex characters in the search literally ("c++")', async () => {
    const res = await request(app).get('/api/applications').query({ search: 'c++' });

    expect(res.status).toBe(200);
    expect(res.body.data.map((a) => a.role)).toEqual(['C++ Engineer']);
  });

  it('does not throw on an unbalanced "(" search', async () => {
    const res = await request(app).get('/api/applications').query({ search: '(' });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  it('combines status filter and search', async () => {
    const res = await request(app).get('/api/applications?status=interview&search=initech');
    expect(res.body.data.map((a) => a.company)).toEqual(['Initech']);
  });

  it('sorts by appliedDate ascending and descending', async () => {
    const asc = await request(app).get('/api/applications?sort=appliedDate');
    expect(asc.body.data.map((a) => a.company)).toEqual([
      'Umbrella',
      'Initech',
      'Acme Corp',
      'Globex',
    ]);

    const desc = await request(app).get('/api/applications?sort=-appliedDate');
    expect(desc.body.data.map((a) => a.company)).toEqual([
      'Globex',
      'Acme Corp',
      'Initech',
      'Umbrella',
    ]);
  });

  it('treats empty query params as not provided', async () => {
    const res = await request(app).get('/api/applications?status=&search=&sort=');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(4);
  });

  it('returns 400 for an unknown sort value', async () => {
    const res = await request(app).get('/api/applications?sort=salary');
    expectErrorShape(res, 400);
    expect(fieldsIn(res)).toEqual(['sort']);
  });

  it('returns 400 for an unknown status value', async () => {
    const res = await request(app).get('/api/applications?status=ghosted');
    expectErrorShape(res, 400);
    expect(fieldsIn(res)).toEqual(['status']);
  });

  it('rejects query operators instead of passing them to Mongo', async () => {
    const res = await request(app).get('/api/applications?status[$ne]=offer');
    expectErrorShape(res, 400);
    expect(fieldsIn(res)).toEqual(['status']);
  });
});

describe('GET /api/applications/stats', () => {
  it('returns all five statuses zero-filled when empty', async () => {
    const res = await request(app).get('/api/applications/stats');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      counts: { wishlist: 0, applied: 0, interview: 0, offer: 0, rejected: 0 },
      total: 0,
    });
  });

  it('counts applications per status (route is not treated as an id)', async () => {
    await seed();
    const res = await request(app).get('/api/applications/stats');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      counts: { wishlist: 0, applied: 1, interview: 2, offer: 1, rejected: 0 },
      total: 4,
    });
  });
});

describe('GET /api/applications/:id', () => {
  it('returns the application', async () => {
    const created = await Application.create(validApplication);
    const res = await request(app).get(`/api/applications/${created.id}`);

    expect(res.status).toBe(200);
    expect(res.body.data.company).toBe('Acme Corp');
  });

  it('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/applications/not-an-id');
    expectErrorShape(res, 400);
    expect(fieldsIn(res)).toEqual(['id']);
  });

  it('returns 404 for an id that does not exist', async () => {
    const res = await request(app).get(`/api/applications/${new mongoose.Types.ObjectId()}`);
    expectErrorShape(res, 404);
    expect(res.body.error.message).toBe('Application not found');
  });
});

describe('PUT /api/applications/:id', () => {
  it('replaces the editable fields', async () => {
    const created = await Application.create(validApplication);
    const res = await request(app)
      .put(`/api/applications/${created.id}`)
      .send({ company: 'Acme Corp', role: 'Senior Frontend Developer', status: 'interview' });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ role: 'Senior Frontend Developer', status: 'interview' });
    // Optional fields left out of a PUT are cleared.
    expect(res.body.data.notes).toBeUndefined();

    const saved = await Application.findById(created.id).lean();
    expect(saved).toMatchObject({ role: 'Senior Frontend Developer', status: 'interview' });
    expect(saved).not.toHaveProperty('notes');
    expect(saved).not.toHaveProperty('salary');
  });

  it('keeps the current status when status is omitted', async () => {
    const created = await Application.create({ ...validApplication, status: 'offer' });
    const res = await request(app)
      .put(`/api/applications/${created.id}`)
      .send({ company: 'Acme Corp', role: 'Dev' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('offer');
    expect((await Application.findById(created.id).lean()).status).toBe('offer');
  });

  it('returns 400 with field names for invalid data', async () => {
    const created = await Application.create(validApplication);
    const res = await request(app).put(`/api/applications/${created.id}`).send({ company: '' });

    expectErrorShape(res, 400);
    expect(fieldsIn(res).sort()).toEqual(['company', 'role']);
    // A rejected update leaves the stored document untouched.
    expect(await Application.findById(created.id).lean()).toMatchObject({
      company: 'Acme Corp',
      role: 'Frontend Developer',
    });
  });

  it('returns 404 for a missing application', async () => {
    const res = await request(app)
      .put(`/api/applications/${new mongoose.Types.ObjectId()}`)
      .send({ company: 'X', role: 'Y' });
    expectErrorShape(res, 404);
  });
});

describe('PATCH /api/applications/:id/status', () => {
  it('updates only the status', async () => {
    const created = await Application.create(validApplication);
    const res = await request(app)
      .patch(`/api/applications/${created.id}/status`)
      .send({ status: 'offer', company: 'Ignored' });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'offer', company: 'Acme Corp' });
    expect(await Application.findById(created.id).lean()).toMatchObject({
      status: 'offer',
      company: 'Acme Corp',
    });
  });

  it('returns 400 for an invalid status', async () => {
    const created = await Application.create(validApplication);
    const res = await request(app)
      .patch(`/api/applications/${created.id}/status`)
      .send({ status: 'ghosted' });

    expectErrorShape(res, 400);
    expect(fieldsIn(res)).toEqual(['status']);
    expect((await Application.findById(created.id).lean()).status).toBe('applied');
  });

  it('returns 404 for a missing application', async () => {
    const res = await request(app)
      .patch(`/api/applications/${new mongoose.Types.ObjectId()}/status`)
      .send({ status: 'offer' });
    expectErrorShape(res, 404);
  });
});

describe('DELETE /api/applications/:id', () => {
  it('deletes the application', async () => {
    const created = await Application.create(validApplication);

    const res = await request(app).delete(`/api/applications/${created.id}`);
    expect(res.status).toBe(204);

    const after = await request(app).get(`/api/applications/${created.id}`);
    expect(after.status).toBe(404);
  });

  it('returns 404 for a missing application', async () => {
    const res = await request(app).delete(`/api/applications/${new mongoose.Types.ObjectId()}`);
    expectErrorShape(res, 404);
  });

  it('returns 400 for a malformed id', async () => {
    const res = await request(app).delete('/api/applications/123');
    expectErrorShape(res, 400);
  });
});

describe('unknown routes', () => {
  it('returns 404 with the standard error shape', async () => {
    const res = await request(app).get('/api/nope');
    expectErrorShape(res, 404);
    expect(res.body.error.message).toBe('Route not found: GET /api/nope');
  });
});
