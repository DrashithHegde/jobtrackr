// One fetch wrapper for the whole API. Every failure becomes an ApiError the UI can read:
// { message, status, details: [{ field, message }] }. status 0 means the server was unreachable.
export class ApiError extends Error {
  constructor(message, { status = 0, details = [] } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }

  // { company: 'Company is required', ... } for showing errors next to form fields.
  fieldErrors() {
    return Object.fromEntries(this.details.map(({ field, message }) => [field, message]));
  }
}

const API_BASE = '/api';

async function parseBody(response) {
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null; // e.g. an HTML error page from a proxy
  }
}

async function request(path, { method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      signal,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Could not reach the server. Check that it is running and try again.');
  }

  const payload = await parseBody(response);
  if (!response.ok) {
    const error = payload && payload.error;
    throw new ApiError(error?.message || `Request failed (${response.status})`, {
      status: response.status,
      details: Array.isArray(error?.details) ? error.details : [],
    });
  }
  return payload ? payload.data : null;
}

function toQueryString(params) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) query.set(key, value);
  }
  const text = query.toString();
  return text ? `?${text}` : '';
}

export const listApplications = ({ status, search, sort } = {}, { signal } = {}) =>
  request(`/applications${toQueryString({ status, search, sort })}`, { signal });

export const getApplication = (id, { signal } = {}) =>
  request(`/applications/${encodeURIComponent(id)}`, { signal });

export const createApplication = (data) => request('/applications', { method: 'POST', body: data });

export const updateApplication = (id, data) =>
  request(`/applications/${encodeURIComponent(id)}`, { method: 'PUT', body: data });

export const updateApplicationStatus = (id, status) =>
  request(`/applications/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { status },
  });

export const deleteApplication = (id) =>
  request(`/applications/${encodeURIComponent(id)}`, { method: 'DELETE' });

export const getStats = ({ signal } = {}) => request('/applications/stats', { signal });
