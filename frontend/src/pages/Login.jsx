import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, GitBranch } from "lucide-react";
import { getDashboardPath } from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { BACKEND_URL } from "../services/api";

export default function Login() {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const oauthError = searchParams.get("error");

  const handleChange = (event) => {
    setFormData((prev) => ({
      ...prev,
      [event.target.name]: event.target.value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!formData.email.trim() || !formData.password) {
      setError("Please enter both email and password.");
      return;
    }

    try {
      setSubmitting(true);
      const user = await login(formData);
      navigate(getDashboardPath(user.role));
    } catch (err) {
      if (!err.response) {
        setError(
          "Cannot connect to the server. Make sure the backend is running on port 5000."
        );
      } else {
        setError(
          err.response?.data?.message ||
            "Login failed. Please check your credentials."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGitHubLogin = () => {
    window.location.href = `${BACKEND_URL}/api/auth/github`;
  };

  return (
    <div className="auth-split-page">
      <div className="auth-photo-panel">
        <img
          src="/events/music-night.jpg"
          alt="Live concert audience"
          className="auth-photo-img"
        />
        <div className="auth-photo-overlay" />
        <div className="auth-photo-caption">
          <h2>Welcome back to EventEase</h2>
          <p>
            Pick up your QR passes, track bookings, and discover live events
            happening near you.
          </p>
        </div>
      </div>

      <div className="auth-form-panel">
        <div className="card auth-form-card">
          <h1>Log in</h1>
          <p className="muted-text auth-subtext">
            Enter your account details to continue.
          </p>

          {(error || oauthError) && (
            <div className="alert alert-error" role="alert">
              {error || `GitHub login error: ${oauthError.replaceAll("_", " ")}`}
            </div>
          )}

          <form onSubmit={handleSubmit} className="stack-form">
            <div className="form-field">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="password">Password</label>
              <div className="password-input-wrap">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={submitting}
            >
              {submitting ? "Logging in..." : "Log in"}
            </button>
          </form>

          <div className="auth-or-divider">
            <span>or</span>
          </div>

          <button
            type="button"
            onClick={handleGitHubLogin}
            className="btn btn-secondary btn-full"
          >
            <GitBranch size={16} aria-hidden="true" /> Continue with GitHub
          </button>

          <p className="auth-bottom-link">
            Don&apos;t have an account? <Link to="/signup">Sign up</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
