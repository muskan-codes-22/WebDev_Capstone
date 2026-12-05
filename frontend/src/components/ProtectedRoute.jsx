import { Link, Navigate } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "../context/AuthContext";

/**
 * Protects private routes and optionally enforces role-based access control.
 */
export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="container">
        <div className="card state-card">
          <p className="muted-text">Checking your session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="container">
        <div className="card state-card">
          <div className="state-icon danger" aria-hidden="true">
            <ShieldAlert size={28} />
          </div>
          <h2>Access denied</h2>
          <p className="muted-text">
            Your account role (<strong>{user.role}</strong>) doesn&apos;t have
            permission to view this page.
          </p>
          <Link to="/" className="btn btn-primary">
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
