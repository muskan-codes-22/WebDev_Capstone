import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, GitBranch } from "lucide-react";
import { getDashboardPath } from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { BACKEND_URL } from "../services/api";

export default function Signup() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "user",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (event) => {
    setFormData((prev) => ({
      ...prev,
      [event.target.name]: event.target.value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!formData.name.trim() || !formData.email.trim() || !formData.password) {
      setError("All fields are required.");
      return;
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    try {
      setSubmitting(true);
      const user = await register(formData);
      navigate(getDashboardPath(user.role), { state: { isNewUser: true } });
    } catch (err) {
      if (!err.response) {
        setError(
          "Cannot connect to the server. Make sure the backend is running on port 5000."
        );
      } else {
        setError(
          err.response?.data?.message || "Signup failed. Please try again."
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
          src="/events/design-workshop.jpg"
          alt="Creative workshop attendees"
          className="auth-photo-img"
        />
        <div className="auth-photo-overlay" />
        <div className="auth-photo-caption">
          <h2>Join EventEase</h2>
          <p>
            Book tickets to your favorite experiences or publish your own events
            and manage attendees in real time.
          </p>
        </div>
      </div>

      <div className="auth-form-panel">
        <div className="card auth-form-card">
          <h1>Create account</h1>
          <p className="muted-text auth-subtext">
            Sign up as an attendee or an event organizer.
          </p>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="stack-form">
            <div className="form-field">
              <label htmlFor="name">Full name</label>
              <input
                id="name"
                name="name"
                type="text"
                placeholder="Muskan Sharma"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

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
                  placeholder="Minimum 6 characters"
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

            <div className="form-field">
              <label htmlFor="role">Account type</label>
              <select
                id="role"
                name="role"
                value={formData.role}
                onChange={handleChange}
              >
                <option value="user">User (Discover &amp; book tickets)</option>
                <option value="organizer">
                  Organizer (Create &amp; manage events)
                </option>
              </select>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={submitting}
            >
              {submitting ? "Creating account..." : "Sign up"}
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
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
