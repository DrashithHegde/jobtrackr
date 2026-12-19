import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import EditApplication from '../src/pages/EditApplication';
import { jsonResponse, mockFetch, sampleApplications } from './helpers';

function renderEditPage(id) {
  render(
    <MemoryRouter initialEntries={[`/applications/${id}/edit`]}>
      <Routes>
        <Route path="/applications/:id/edit" element={<EditApplication />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('EditApplication', () => {
  it('loads the application into the form', async () => {
    mockFetch(() => jsonResponse({ data: sampleApplications[0] }));
    renderEditPage(sampleApplications[0]._id);

    expect(await screen.findByLabelText(/company/i)).toHaveValue('Acme Corp');
    expect(screen.getByLabelText(/applied date/i)).toHaveValue('2026-11-01');
    expect(screen.getByLabelText(/^status/i)).toHaveValue('interview');
  });

  it('shows a friendly message for a missing application (404)', async () => {
    mockFetch(() => jsonResponse({ error: { message: 'Application not found' } }, 404));
    renderEditPage('64b000000000000000000099');

    expect(await screen.findByText('Application not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to dashboard' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  it('shows a friendly message for a malformed id (400)', async () => {
    mockFetch(() =>
      jsonResponse(
        { error: { message: 'Invalid application id', details: [{ field: 'id', message: 'x' }] } },
        400,
      ),
    );
    renderEditPage('not-an-id');

    expect(await screen.findByText('That link isn’t valid')).toBeInTheDocument();
  });
});
