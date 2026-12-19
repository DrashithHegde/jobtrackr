import { SORT_OPTIONS, STATUSES, STATUS_LABELS } from '../constants';
import styles from './FilterBar.module.css';

export default function FilterBar({ filters, onChange }) {
  const update = (key) => (event) => onChange({ ...filters, [key]: event.target.value });

  return (
    <form className={styles.bar} role="search" onSubmit={(event) => event.preventDefault()}>
      <div className={styles.field}>
        <label htmlFor="filter-search">Search</label>
        <input
          id="filter-search"
          type="search"
          placeholder="Company or role"
          value={filters.search}
          onChange={update('search')}
          maxLength={100}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor="filter-status">Status</label>
        <select id="filter-status" value={filters.status} onChange={update('status')}>
          <option value="">All statuses</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.field}>
        <label htmlFor="filter-sort">Sort by</label>
        <select id="filter-sort" value={filters.sort} onChange={update('sort')}>
          {SORT_OPTIONS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
    </form>
  );
}
