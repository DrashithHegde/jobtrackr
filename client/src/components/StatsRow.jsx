import { STATUSES, STATUS_LABELS } from '../constants';
import styles from './StatsRow.module.css';

// Count per status. While loading, or if stats failed, shows "–" instead of a number.
export default function StatsRow({ counts, total, error }) {
  const show = (n) => (typeof n === 'number' ? n : '–');

  return (
    <section aria-labelledby="stats-heading" className={styles.section}>
      <h2 id="stats-heading" className="visually-hidden">
        Applications by status
      </h2>
      <dl className={styles.row}>
        <div className={`${styles.tile} ${styles.total}`}>
          <dt>Total</dt>
          <dd>{show(total)}</dd>
        </div>
        {STATUSES.map((status) => (
          <div key={status} className={`${styles.tile} ${styles[status]}`}>
            <dt>{STATUS_LABELS[status]}</dt>
            <dd>{show(counts?.[status])}</dd>
          </div>
        ))}
      </dl>
      {error && (
        <p className={styles.error} role="alert">
          Couldn&apos;t load the counts: {error}
        </p>
      )}
    </section>
  );
}
