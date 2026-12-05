import { Link } from "react-router-dom";
import { SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="container">
      <div className="card state-card">
        <div className="state-icon" aria-hidden="true">
          <SearchX size={28} />
        </div>
        <h1>Page not found</h1>
        <p className="muted-text">
          Sorry, we couldn&apos;t find the page you&apos;re looking for.
        </p>
        <div className="state-actions">
          <Link to="/" className="btn btn-primary">
            Go home
          </Link>
          <Link to="/events" className="btn btn-secondary">
            Explore events
          </Link>
        </div>
      </div>
    </div>
  );
}
