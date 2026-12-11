import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';

export function NotFoundPage() {
  return (
    <section className="mx-auto max-w-lg py-16 text-center">
      <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-primary-light text-primary-dark">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">404 Not Found</p>
      <h1 className="mt-2 text-3xl font-bold text-primary-dark">Page Not Found</h1>
      <p className="mt-3 text-sm leading-relaxed text-text-secondary">
        The page or event you are looking for does not exist or may have been moved.
      </p>
      <div className="mt-7 flex justify-center gap-3">
        <Link to="/">
          <Button variant="primary">Back to Home</Button>
        </Link>
        <Link to="/events">
          <Button variant="outline">Explore Events</Button>
        </Link>
      </div>
    </section>
  );
}
