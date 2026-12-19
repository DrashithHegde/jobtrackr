import { Link } from 'react-router-dom';
import { EmptyState } from '../components/States';

export default function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <EmptyState title="There’s nothing at this address.">
        <Link to="/" className="button">
          Go to the dashboard
        </Link>
      </EmptyState>
    </>
  );
}
