import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  deleteApplication,
  getStats,
  listApplications,
  updateApplicationStatus,
} from '../api/applications';
import ApplicationList from '../components/ApplicationList';
import FilterBar from '../components/FilterBar';
import StatsRow from '../components/StatsRow';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { DEFAULT_SORT } from '../constants';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import styles from './Dashboard.module.css';

const INITIAL_FILTERS = { status: '', search: '', sort: DEFAULT_SORT };

// Loads data whenever `deps` change; aborts the previous request so stale responses are ignored.
function useLoader(load, deps) {
  const [state, setState] = useState({ status: 'loading', data: null, error: '' });

  useEffect(() => {
    const controller = new AbortController();
    setState((prev) => ({ ...prev, status: 'loading', error: '' }));
    load(controller.signal)
      .then((data) => setState({ status: 'ready', data, error: '' }))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setState((prev) => ({ ...prev, status: 'error', error: err.message }));
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deps are passed in by the caller
  }, deps);

  return state;
}

// Success message passed from the New/Edit pages via router state, shown once.
function useFlashMessage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [message, setMessage] = useState(location.state?.flash || '');

  useEffect(() => {
    if (location.state?.flash) {
      // Clear it from history so a refresh doesn't show it again.
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  return [message, () => setMessage('')];
}

export default function Dashboard() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  // Its value means nothing; bumping it only makes the list and stats loaders fetch again.
  const [reloadKey, setReloadKey] = useState(0);
  const [flash, dismissFlash] = useFlashMessage();
  const search = useDebouncedValue(filters.search.trim(), 300);

  const list = useLoader(
    (signal) =>
      listApplications({ status: filters.status, search, sort: filters.sort }, { signal }),
    [filters.status, search, filters.sort, reloadKey],
  );
  const stats = useLoader((signal) => getStats({ signal }), [reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  const handleStatusChange = useCallback(
    async (id, status) => {
      await updateApplicationStatus(id, status);
      reload();
    },
    [reload],
  );

  const handleDelete = useCallback(
    async (id) => {
      await deleteApplication(id);
      reload();
    },
    [reload],
  );

  const hasFilters = Boolean(filters.status || search);
  const applications = list.data || [];

  function renderList() {
    // Keep showing the previous results while a refresh is in flight.
    if (list.status === 'loading' && !list.data) {
      return <LoadingState message="Loading applications…" />;
    }
    if (list.status === 'error') {
      return (
        <ErrorState title="Couldn't load your applications" message={list.error} onRetry={reload} />
      );
    }
    if (applications.length === 0) {
      return hasFilters ? (
        <EmptyState title="No applications match your filters.">
          <button
            type="button"
            className="button button-secondary"
            onClick={() => setFilters(INITIAL_FILTERS)}
          >
            Clear filters
          </button>
        </EmptyState>
      ) : (
        <EmptyState title="No applications yet.">
          <p>Add the first job you applied for to start tracking it.</p>
          <Link to="/applications/new" className="button">
            Add your first application
          </Link>
        </EmptyState>
      );
    }
    return (
      <div aria-busy={list.status === 'loading'}>
        <ApplicationList
          applications={applications}
          onStatusChange={handleStatusChange}
          onDelete={handleDelete}
        />
      </div>
    );
  }

  return (
    <>
      <div className={styles.heading}>
        <h1>Your applications</h1>
      </div>

      {flash && (
        <div className={styles.flash} role="status">
          <span>{flash}</span>
          <button type="button" className={styles.dismiss} onClick={dismissFlash}>
            <span aria-hidden="true">×</span>
            <span className="visually-hidden">Dismiss message</span>
          </button>
        </div>
      )}

      <StatsRow
        counts={stats.data?.counts}
        total={stats.data?.total}
        error={stats.status === 'error' ? stats.error : ''}
      />

      <FilterBar filters={filters} onChange={setFilters} />

      {renderList()}
    </>
  );
}
