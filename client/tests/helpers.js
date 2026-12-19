import { vi } from 'vitest';

// A minimal fetch Response: the API client only uses ok, status and text().
export function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => (body === undefined ? '' : JSON.stringify(body)),
  };
}

// Stubs global fetch with a router: handler(method, path) returns a jsonResponse or throws.
export function mockFetch(handler) {
  const fetchMock = vi.fn(async (url, options = {}) => {
    const method = options.method || 'GET';
    const { pathname, search } = new URL(url, 'http://localhost');
    return handler(method, pathname, new URLSearchParams(search));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

export const sampleApplications = [
  {
    _id: '64b000000000000000000001',
    company: 'Acme Corp',
    role: 'Frontend Developer',
    status: 'interview',
    appliedDate: '2026-11-01T00:00:00.000Z',
    location: 'Remote',
    jobUrl: 'https://acme.example/jobs/1',
  },
  {
    _id: '64b000000000000000000002',
    company: 'Globex',
    role: 'Backend Engineer',
    status: 'applied',
  },
];

export const sampleStats = {
  counts: { wishlist: 0, applied: 1, interview: 1, offer: 0, rejected: 0 },
  total: 2,
};
