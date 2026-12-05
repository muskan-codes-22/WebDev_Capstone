import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getDashboardPath } from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

export default function OAuthSuccess() {
  const [searchParams] = useSearchParams();
  const [error, setError] = useState("");
  const { completeOAuthLogin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const token = searchParams.get("token");

    if (!token) {
      setError("No authentication token received from GitHub login.");
      return;
    }

    const finishLogin = async () => {
      try {
        const user = await completeOAuthLogin(token);
        navigate(getDashboardPath(user.role), { replace: true });
      } catch {
        setError("Failed to verify GitHub login session. Please try again.");
      }
    };

    finishLogin();
  }, [searchParams, completeOAuthLogin, navigate]);

  return (
    <div className="container">
      <div className="card state-card">
        {error ? (
          <>
            <h2>GitHub login failed</h2>
            <p className="muted-text">{error}</p>
            <Link to="/login" className="btn btn-primary">
              Back to login
            </Link>
          </>
        ) : (
          <p className="muted-text">Completing GitHub sign-in, please wait...</p>
        )}
      </div>
    </div>
  );
}
