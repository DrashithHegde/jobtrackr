import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { STATUSES, STATUS_LABELS } from '../constants';
import { formatDate } from '../utils/date';
import StatusBadge from './StatusBadge';
import styles from './ApplicationCard.module.css';

export default function ApplicationCard({ application, onStatusChange, onDelete }) {
  const { _id: id, company, role, status, appliedDate, location, jobUrl } = application;
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const cancelRef = useRef(null);

  // Move focus into the confirmation so keyboard users land on it.
  useEffect(() => {
    if (confirmingDelete) cancelRef.current?.focus();
  }, [confirmingDelete]);

  // Runs a card action with the controls disabled. `busy` is cleared here only when the action
  // fails. On success the caller decides: a status change clears it itself, while a delete leaves
  // it set because the card is removed from the list.
  async function run(action) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message || 'Something went wrong');
      setBusy(false);
    }
  }

  const handleStatusChange = (event) => {
    const next = event.target.value;
    run(async () => {
      await onStatusChange(id, next);
      setBusy(false);
    });
  };

  // On success the card is removed from the list, so busy stays true until it unmounts.
  const handleConfirmDelete = () => run(() => onDelete(id));

  return (
    <article className={styles.card} aria-busy={busy}>
      <header className={styles.header}>
        <div>
          <h3 className={styles.role}>{role}</h3>
          <p className={styles.company}>{company}</p>
        </div>
        <StatusBadge status={status} />
      </header>

      <dl className={styles.meta}>
        {appliedDate && (
          <div>
            <dt>Applied</dt>
            <dd>{formatDate(appliedDate)}</dd>
          </div>
        )}
        {location && (
          <div>
            <dt>Location</dt>
            <dd>{location}</dd>
          </div>
        )}
      </dl>

      {jobUrl && (
        <a className={styles.link} href={jobUrl} target="_blank" rel="noopener noreferrer">
          View job posting<span className="visually-hidden"> (opens in a new tab)</span>
        </a>
      )}

      <div className={styles.actions}>
        <label className={styles.statusControl}>
          <span className="visually-hidden">
            Status for {role} at {company}
          </span>
          <select value={status} onChange={handleStatusChange} disabled={busy}>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </label>

        <Link className="button button-secondary" to={`/applications/${id}/edit`}>
          Edit
          <span className="visually-hidden">
            {' '}
            {role} at {company}
          </span>
        </Link>

        {!confirmingDelete && (
          <button
            type="button"
            className="button button-danger-outline"
            onClick={() => setConfirmingDelete(true)}
            disabled={busy}
          >
            Delete
            <span className="visually-hidden">
              {' '}
              {role} at {company}
            </span>
          </button>
        )}
      </div>

      {confirmingDelete && (
        <div className={styles.confirm} role="group" aria-label="Confirm delete">
          <p>Delete this application? This can&apos;t be undone.</p>
          <div className={styles.confirmButtons}>
            <button
              type="button"
              className="button button-danger"
              onClick={handleConfirmDelete}
              disabled={busy}
            >
              {busy ? 'Deleting…' : 'Yes, delete'}
            </button>
            <button
              type="button"
              className="button button-secondary"
              ref={cancelRef}
              onClick={() => setConfirmingDelete(false)}
              disabled={busy}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </article>
  );
}
