import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import Dashboard from '../src/pages/Dashboard';
import { jsonResponse, mockFetch, sampleApplications, sampleStats } from './helpers';

function renderDashboard() {
  render(
    <MemoryRouter>
      <Dashboard />
    </MemoryRouter>,
  );
  return userEvent.setup();
}

// A working API: GET list/stats, PATCH status, DELETE.
function mockWorkingApi() {
  return mockFetch((method, path) => {
    if (path === '/api/applications/stats') return jsonResponse({ data: sampleStats });
    if (path === '/api/applications' && method === 'GET') {
      return jsonResponse({ data: sampleApplications });
    }
    if (method === 'DELETE') return jsonResponse(undefined, 204);
    throw new Error(`Unexpected request: ${method} ${path}`);
  });
}

describe('Dashboard', () => {
  it('renders the applications and stats from the API', async () => {
    mockWorkingApi();
    renderDashboard();

    const list = await screen.findByRole('list', { name: 'Applications' });
    const cards = within(list).getAllByRole('article');
    expect(cards).toHaveLength(2);

    const first = within(cards[0]);
    expect(first.getByRole('heading', { name: 'Frontend Developer' })).toBeInTheDocument();
    expect(first.getByText('Acme Corp')).toBeInTheDocument();
    expect(first.getByText('Remote')).toBeInTheDocument();
    // The app formats dates in the user's locale ("Nov 1, 2026" in en-US, "1 Nov 2026" in en-IN),
    // so build the expected text the same way rather than hard-coding one locale.
    const expectedDate = new Date('2026-11-01T00:00:00Z').toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
    const appliedOn = first.getByText(expectedDate);
    // Stored as midnight UTC: must show the 1st, never the 31st (the west-of-UTC off-by-one).
    expect(appliedOn).toHaveTextContent(/\b1\b/);
    expect(appliedOn).not.toHaveTextContent(/31/);
    expect(first.getByRole('link', { name: /view job posting/i })).toHaveAttribute(
      'rel',
      'noopener noreferrer',
    );

    const stats = await screen.findByRole('region', { name: 'Applications by status' });
    expect(within(stats).getByText('Total').nextSibling).toHaveTextContent('2');
    expect(within(stats).getByText('Interview').nextSibling).toHaveTextContent('1');
    expect(within(stats).getByText('Offer').nextSibling).toHaveTextContent('0');
  });

  it('shows an error state when the request fails', async () => {
    mockFetch(() => {
      throw new TypeError('Failed to fetch');
    });
    renderDashboard();

    expect(await screen.findByText("Couldn't load your applications")).toBeInTheDocument();
    expect(
      screen.getByText('Could not reach the server. Check that it is running and try again.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('shows the server error message for a failed response', async () => {
    mockFetch(() => jsonResponse({ error: { message: 'Internal server error' } }, 500));
    renderDashboard();

    expect(await screen.findByText("Couldn't load your applications")).toBeInTheDocument();
    expect(screen.getByText('Internal server error')).toBeInTheDocument();
  });

  it('shows an empty state when there are no applications', async () => {
    mockFetch((method, path) =>
      path === '/api/applications/stats'
        ? jsonResponse({ data: { counts: {}, total: 0 } })
        : jsonResponse({ data: [] }),
    );
    renderDashboard();

    expect(await screen.findByText('No applications yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add your first application' })).toBeInTheDocument();
  });

  it('asks for confirmation before deleting', async () => {
    const fetchMock = mockWorkingApi();
    const user = renderDashboard();
    const deleteCalls = () => fetchMock.mock.calls.filter(([, opts]) => opts?.method === 'DELETE');

    await user.click(
      await screen.findByRole('button', { name: 'Delete Frontend Developer at Acme Corp' }),
    );

    // Confirmation is shown, focus moves to Cancel, and nothing has been deleted yet.
    const confirm = screen.getByRole('group', { name: 'Confirm delete' });
    expect(within(confirm).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    expect(deleteCalls()).toHaveLength(0);

    await user.click(within(confirm).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('group', { name: 'Confirm delete' })).not.toBeInTheDocument();
    expect(deleteCalls()).toHaveLength(0);

    await user.click(
      screen.getByRole('button', { name: 'Delete Frontend Developer at Acme Corp' }),
    );
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }));

    expect(deleteCalls()).toHaveLength(1);
    expect(deleteCalls()[0][0]).toBe('/api/applications/64b000000000000000000001');
  });
});
