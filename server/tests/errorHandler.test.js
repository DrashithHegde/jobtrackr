import { describe, it, expect, afterEach, vi } from 'vitest';

// No database needed: body-parser errors happen before any controller runs, and the
// remaining branches are exercised by calling the middleware directly.
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const errorHandler = require('../src/middleware/errorHandler');

// A minimal stand-in for Express's res, recording what the handler sends.
function fakeResponse() {
  return {
    statusCode: undefined,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function handle(err) {
  const res = fakeResponse();
  errorHandler(err, {}, res, () => {});
  return res;
}

const ORIGINAL_ENV = process.env.NODE_ENV;
afterEach(() => {
  process.env.NODE_ENV = ORIGINAL_ENV;
  vi.restoreAllMocks();
});

// The handler logs 500s server-side; keep that out of the test output.
const silenceConsoleError = () => vi.spyOn(console, 'error').mockImplementation(() => {});

describe('central error handler', () => {
  it('returns 400 for a malformed JSON body', async () => {
    const res = await request(app)
      .post('/api/applications')
      .set('Content-Type', 'application/json')
      .send('{"company": ');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: { message: 'Request body is not valid JSON' } });
  });

  it('returns 413 for a body over the 100kb limit', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send({ company: 'A', role: 'B', notes: 'x'.repeat(150 * 1024) });
    expect(res.status).toBe(413);
    expect(res.body).toEqual({ error: { message: 'Request body is too large' } });
  });

  it('maps a Mongoose ValidationError to 400 with field details', () => {
    const err = new mongoose.Error.ValidationError();
    err.addError(
      'company',
      new mongoose.Error.ValidatorError({ path: 'company', message: 'Company is required' }),
    );
    const res = handle(err);
    expect(res.statusCode).toBe(400);
    expect(res.body.error.details).toEqual([{ field: 'company', message: 'Company is required' }]);
  });

  it('maps a Mongoose CastError to 400 naming the field', () => {
    const res = handle(new mongoose.Error.CastError('ObjectId', 'nope', '_id'));
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toEqual({
      message: 'Invalid _id',
      details: [{ field: '_id', message: 'Invalid value for _id' }],
    });
  });

  it('hides the cause and stack of an unexpected error in production', () => {
    process.env.NODE_ENV = 'production';
    silenceConsoleError();
    const res = handle(new Error('database password is hunter2'));
    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ error: { message: 'Internal server error' } });
  });

  it('includes the stack for a 500 only in development', () => {
    process.env.NODE_ENV = 'development';
    silenceConsoleError();
    const res = handle(new Error('boom'));
    expect(res.statusCode).toBe(500);
    expect(res.body.error.stack).toContain('boom');
  });
});
