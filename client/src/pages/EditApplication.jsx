import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getApplication, updateApplication } from '../api/applications';
import ApplicationForm from '../components/ApplicationForm';
import { ErrorState, LoadingState } from '../components/States';
import { toDateInputValue } from '../utils/date';
import { EMPTY_FORM } from '../utils/validation';

function toFormValues(application) {
  return {
    ...EMPTY_FORM,
    company: application.company ?? '',
    role: application.role ?? '',
    status: application.status ?? 'applied',
    appliedDate: toDateInputValue(application.appliedDate),
    location: application.location ?? '',
    jobUrl: application.jobUrl ?? '',
    salary:
      application.salary === undefined || application.salary === null
        ? ''
        : String(application.salary),
    notes: application.notes ?? '',
  };
}

// Friendly wording for the ways loading an application can fail.
function describeLoadError(error) {
  if (error.status === 404) {
    return {
      title: 'Application not found',
      message: 'It may have been deleted, or the link is out of date.',
    };
  }
  if (error.status === 400) {
    return {
      title: 'That link isn’t valid',
      message: 'The application id in the address is malformed.',
    };
  }
  return { title: 'Couldn’t load this application', message: error.message, retry: true };
}

export default function EditApplication() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState({ status: 'loading', application: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading', application: null, error: null });
    getApplication(id, { signal: controller.signal })
      .then((application) => setState({ status: 'ready', application, error: null }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState({ status: 'error', application: null, error });
      });
    return () => controller.abort();
  }, [id, attempt]);

  async function handleSubmit(payload) {
    await updateApplication(id, payload);
    navigate('/', { state: { flash: 'Changes saved.' } });
  }

  let content;
  if (state.status === 'loading') {
    content = <LoadingState message="Loading application…" />;
  } else if (state.status === 'error') {
    const { title, message, retry } = describeLoadError(state.error);
    content = (
      <ErrorState
        title={title}
        message={message}
        onRetry={retry ? () => setAttempt((n) => n + 1) : undefined}
      >
        <Link to="/" className="button button-secondary">
          Back to dashboard
        </Link>
      </ErrorState>
    );
  } else {
    content = (
      <ApplicationForm
        key={state.application._id}
        initialValues={toFormValues(state.application)}
        onSubmit={handleSubmit}
        submitLabel="Save changes"
      />
    );
  }

  return (
    <>
      <h1>Edit application</h1>
      {content}
    </>
  );
}
