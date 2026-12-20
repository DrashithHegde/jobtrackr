import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/applications';
import { STATUSES, STATUS_LABELS } from '../constants';
import { todayInputValue } from '../utils/date';
import { toPayload, validateApplication } from '../utils/validation';
import styles from './ApplicationForm.module.css';

// Exported for the test that keeps it in step with the server's editable fields.
export const FORM_FIELDS = [
  'company',
  'role',
  'status',
  'appliedDate',
  'location',
  'jobUrl',
  'salary',
  'notes',
];
const NOTES_MAX = 2000;

function Field({ id, label, required, error, hint, children }) {
  return (
    <div className={styles.field}>
      <label htmlFor={id}>
        {label}
        {required && (
          <span className={styles.required} aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}

// Used by both the New and Edit pages. `onSubmit(payload)` may throw an ApiError; its field
// details are shown under the matching inputs.
export default function ApplicationForm({ initialValues, onSubmit, submitLabel }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef(null);

  const inputProps = (name, { hint } = {}) => ({
    id: name,
    name,
    value: values[name],
    onChange: (event) => {
      setValues((prev) => ({ ...prev, [name]: event.target.value }));
      if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
    },
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby':
      [hint && `${name}-hint`, errors[name] && `${name}-error`].filter(Boolean).join(' ') ||
      undefined,
  });

  function focusFirstError(fieldErrors) {
    const first = FORM_FIELDS.find((name) => fieldErrors[name]);
    if (first) formRef.current?.querySelector(`[name="${first}"]`)?.focus();
  }

  // Puts each server validation error under its input. An error whose field isn't an input on
  // this form (e.g. "id" for a malformed link) would otherwise be invisible, so those messages
  // go in the banner at the top instead of the generic "fix the highlighted fields" text.
  function showServerErrors(err) {
    const serverErrors = err.fieldErrors();
    setErrors(serverErrors);
    const unmatched = err.details.filter(({ field }) => !FORM_FIELDS.includes(field));
    setFormError(
      unmatched.length
        ? unmatched.map((d) => d.message).join(' ')
        : 'Please fix the highlighted fields.',
    );
    focusFirstError(serverErrors);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const clientErrors = validateApplication(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) {
      focusFirstError(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(toPayload(values));
    } catch (err) {
      if (err instanceof ApiError && err.details.length) {
        showServerErrors(err);
      } else {
        setFormError(err.message || 'Something went wrong. Please try again.');
      }
      setSubmitting(false);
    }
  }

  return (
    <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate>
      {formError && (
        <div className={styles.formError} role="alert">
          {formError}
        </div>
      )}

      <div className={styles.grid}>
        <Field id="company" label="Company" required error={errors.company}>
          <input
            type="text"
            maxLength={100}
            autoComplete="organization"
            {...inputProps('company')}
          />
        </Field>

        <Field id="role" label="Role" required error={errors.role}>
          <input type="text" maxLength={100} {...inputProps('role')} />
        </Field>

        <Field id="status" label="Status" error={errors.status}>
          <select {...inputProps('status')}>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </Field>

        <Field id="appliedDate" label="Applied date" error={errors.appliedDate}>
          <input type="date" max={todayInputValue()} {...inputProps('appliedDate')} />
        </Field>

        <Field id="location" label="Location" error={errors.location}>
          <input type="text" placeholder="e.g. Remote, Mumbai" {...inputProps('location')} />
        </Field>

        <Field id="salary" label="Salary" error={errors.salary}>
          <input type="number" min="0" step="any" inputMode="decimal" {...inputProps('salary')} />
        </Field>

        <div className={styles.full}>
          <Field id="jobUrl" label="Job URL" error={errors.jobUrl}>
            <input type="url" placeholder="https://…" {...inputProps('jobUrl')} />
          </Field>
        </div>

        <div className={styles.full}>
          <Field
            id="notes"
            label="Notes"
            error={errors.notes}
            hint={`${values.notes.length}/${NOTES_MAX} characters`}
          >
            <textarea rows={5} {...inputProps('notes', { hint: true })} />
          </Field>
        </div>
      </div>

      <div className={styles.actions}>
        <button type="submit" className="button" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
        <Link to="/" className="button button-secondary">
          Cancel
        </Link>
      </div>
    </form>
  );
}
