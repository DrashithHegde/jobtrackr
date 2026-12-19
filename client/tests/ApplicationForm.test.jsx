import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api/applications';
import ApplicationForm from '../src/components/ApplicationForm';
import { EMPTY_FORM } from '../src/utils/validation';

function renderForm(onSubmit = vi.fn()) {
  render(
    <MemoryRouter>
      <ApplicationForm initialValues={EMPTY_FORM} onSubmit={onSubmit} submitLabel="Save" />
    </MemoryRouter>,
  );
  return { onSubmit, user: userEvent.setup() };
}

describe('ApplicationForm', () => {
  it('shows client validation messages and does not submit', async () => {
    const { onSubmit, user } = renderForm();

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByLabelText(/company/i)).toHaveAccessibleDescription('Company is required');
    expect(screen.getByLabelText(/role/i)).toHaveAccessibleDescription('Role is required');
    expect(screen.getByLabelText(/company/i)).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('validates URL and salary like the server does', async () => {
    const { onSubmit, user } = renderForm();

    await user.type(screen.getByLabelText(/company/i), 'Acme');
    await user.type(screen.getByLabelText(/role/i), 'Developer');
    await user.type(screen.getByLabelText(/job url/i), 'not-a-url');
    await user.type(screen.getByLabelText(/salary/i), '-5');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByLabelText(/job url/i)).toHaveAccessibleDescription(
      'Job URL must be a valid http(s) URL',
    );
    expect(screen.getByLabelText(/salary/i)).toHaveAccessibleDescription(
      'Salary cannot be negative',
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits a trimmed payload without blank optional fields', async () => {
    const { onSubmit, user } = renderForm(vi.fn().mockResolvedValue());

    await user.type(screen.getByLabelText(/company/i), '  Acme  ');
    await user.type(screen.getByLabelText(/role/i), 'Developer');
    await user.type(screen.getByLabelText(/salary/i), '90000');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalledWith({
      company: 'Acme',
      role: 'Developer',
      status: 'applied',
      salary: 90000,
    });
  });

  it('shows server field errors under the matching inputs', async () => {
    const serverError = new ApiError('Validation failed', {
      status: 400,
      details: [
        { field: 'company', message: 'Company must be at most 100 characters' },
        { field: 'appliedDate', message: 'Applied date cannot be in the future' },
      ],
    });
    const { onSubmit, user } = renderForm(vi.fn().mockRejectedValue(serverError));

    await user.type(screen.getByLabelText(/company/i), 'Acme');
    await user.type(screen.getByLabelText(/role/i), 'Developer');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Please fix the highlighted fields.',
    );
    expect(screen.getByLabelText(/company/i)).toHaveAccessibleDescription(
      'Company must be at most 100 characters',
    );
    expect(screen.getByLabelText(/applied date/i)).toHaveAccessibleDescription(
      'Applied date cannot be in the future',
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  it('disables the submit button while saving', async () => {
    let finish;
    const pending = new Promise((resolve) => {
      finish = resolve;
    });
    const { user } = renderForm(vi.fn(() => pending));

    await user.type(screen.getByLabelText(/company/i), 'Acme');
    await user.type(screen.getByLabelText(/role/i), 'Developer');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
    finish();
  });
});
