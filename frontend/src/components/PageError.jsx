import { Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';

export default function PageError({ message, onRetry }) {
  return (
    <div className="card mx-auto flex max-w-md flex-col items-center gap-4 p-8 text-center" role="alert">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-danger-soft text-danger">
        <AlertCircle className="size-6" aria-hidden="true" />
      </span>
      <p className="text-sm text-muted">{message}</p>
      <div className="flex gap-2">
        {onRetry && (
          <button type="button" className="btn-primary" onClick={onRetry}>
            Try again
          </button>
        )}
        <Link to="/materials" className="btn-secondary">
          Back to materials
        </Link>
      </div>
    </div>
  );
}
