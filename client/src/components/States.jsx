import styles from './States.module.css';

// Shared loading / empty / error states, so every page handles them the same way.

export function LoadingState({ message = 'Loading…' }) {
  return (
    <p className={styles.loading} role="status" aria-live="polite">
      <span className={styles.spinner} aria-hidden="true" />
      {message}
    </p>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className={styles.box}>
      <p className={styles.title}>{title}</p>
      {children}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', message, onRetry, children }) {
  return (
    <div className={`${styles.box} ${styles.error}`} role="alert">
      <p className={styles.title}>{title}</p>
      {message && <p>{message}</p>}
      <div className={styles.actions}>
        {onRetry && (
          <button type="button" className="button" onClick={onRetry}>
            Try again
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
