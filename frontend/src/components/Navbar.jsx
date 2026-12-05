import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Search,
  Ticket,
  X,
} from "lucide-react";
import { getCategoryTheme } from "../assets/eventBanners";
import { useAuth } from "../context/AuthContext";
import { fetchEvents, formatEventDate } from "../services/eventService";

/**
 * Maps each user role to its corresponding dashboard route.
 */
export function getDashboardPath(role) {
  if (role === "admin") return "/admin/dashboard";
  if (role === "organizer") return "/organizer/dashboard";
  return "/user/dashboard";
}

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [cachedEvents, setCachedEvents] = useState([]);
  const [searchFocused, setSearchFocused] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const dropdownRef = useRef(null);
  const searchWrapRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Load events once so typing in the navbar search bar filters instantaneously
  useEffect(() => {
    let mounted = true;
    const preloadEvents = async () => {
      try {
        const data = await fetchEvents();
        if (mounted) setCachedEvents(data.events || []);
      } catch {
        // Silent fallback if backend is offline
      }
    };
    preloadEvents();
    return () => {
      mounted = false;
    };
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") {
        setDropdownOpen(false);
        setDrawerOpen(false);
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const quickMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return cachedEvents
      .filter(
        (ev) =>
          ev.title?.toLowerCase().includes(q) ||
          ev.venue?.toLowerCase().includes(q) ||
          ev.category?.toLowerCase().includes(q) ||
          ev.description?.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [cachedEvents, searchQuery]);

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    setSearchFocused(true);

    // If user is already on Explore Events, update the grid filter live as they type
    if (location.pathname === "/events") {
      const trimmed = value.trim();
      navigate(trimmed ? `/events?search=${encodeURIComponent(trimmed)}` : "/events", {
        replace: true,
      });
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setDrawerOpen(false);
    setSearchFocused(false);
    navigate(q ? `/events?search=${encodeURIComponent(q)}` : "/events");
  };

  const handleSelectQuickResult = (eventId) => {
    setSearchFocused(false);
    setDrawerOpen(false);
    navigate(`/events/${eventId}`);
  };

  const handleLogout = () => {
    setDropdownOpen(false);
    setDrawerOpen(false);
    logout();
    navigate("/login");
  };

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : "U";
  const roleLabel = user?.role
    ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
    : "User";

  const showQuickResults = searchFocused && searchQuery.trim().length > 0;

  return (
    <header className="site-navbar">
      <div className="navbar-inner">
        <Link
          to="/"
          className="brand-wordmark"
          onClick={() => setDrawerOpen(false)}
        >
          <span className="brand-icon-wrap" aria-hidden="true">
            <Ticket size={18} />
          </span>
          <span>
            Event<strong>Ease</strong>
          </span>
        </Link>

        <div className="navbar-search-wrap" ref={searchWrapRef}>
          <form
            onSubmit={handleSearchSubmit}
            className="navbar-search"
            role="search"
          >
            <Search size={16} className="navbar-search-icon" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search events, venues or cities"
              placeholder="Search events, venues or cities"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </form>

          {showQuickResults && (
            <div className="card search-instant-dropdown" role="listbox">
              {quickMatches.length === 0 ? (
                <div className="search-dropdown-empty">
                  No events matching &ldquo;{searchQuery.trim()}&rdquo;
                </div>
              ) : (
                <>
                  {quickMatches.map((ev) => {
                    const thumb =
                      ev.imageUrl || getCategoryTheme(ev.category).defaultImage;
                    return (
                      <button
                        key={ev._id}
                        type="button"
                        role="option"
                        className="search-result-row"
                        onClick={() => handleSelectQuickResult(ev._id)}
                      >
                        <img
                          src={thumb}
                          alt={ev.title}
                          className="search-result-thumb"
                        />
                        <div className="search-result-info">
                          <strong>{ev.title}</strong>
                          <span>
                            <MapPin size={12} aria-hidden="true" /> {ev.venue} •{" "}
                            {formatEventDate(ev.date)}
                          </span>
                        </div>
                        <span className="search-result-price">
                          {ev.price === 0 ? "Free" : `Rs. ${ev.price}`}
                        </span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    className="search-dropdown-footer"
                    onClick={handleSearchSubmit}
                  >
                    See all results for &ldquo;{searchQuery.trim()}&rdquo; →
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <nav className="navbar-actions" aria-label="Main navigation">
          <NavLink to="/" end className="nav-item">
            Home
          </NavLink>
          <NavLink to="/events" className="nav-item">
            Explore
          </NavLink>

          {isAuthenticated ? (
            <>
              <NavLink to="/my-bookings" className="nav-item">
                My Bookings
              </NavLink>
              <NavLink
                to={getDashboardPath(user.role)}
                className="nav-item"
              >
                Dashboard
              </NavLink>

              <div className="avatar-menu-wrap" ref={dropdownRef}>
                <button
                  type="button"
                  className="avatar-trigger"
                  onClick={() => setDropdownOpen((prev) => !prev)}
                  aria-expanded={dropdownOpen}
                  aria-haspopup="menu"
                  aria-label="Account menu"
                >
                  <span className="avatar-circle">{userInitial}</span>
                  <span className="avatar-name">{user.name}</span>
                  <ChevronDown size={15} />
                </button>

                {dropdownOpen && (
                  <div className="avatar-dropdown card" role="menu">
                    <div className="dropdown-user-info">
                      <strong>{user.name}</strong>
                      <span className="dropdown-email">{user.email}</span>
                      <span className={`role-pill role-${user.role}`}>
                        {roleLabel}
                      </span>
                    </div>

                    <Link
                      to={getDashboardPath(user.role)}
                      className="dropdown-link"
                      role="menuitem"
                      onClick={() => setDropdownOpen(false)}
                    >
                      <LayoutDashboard size={15} /> Dashboard
                    </Link>

                    <button
                      type="button"
                      className="dropdown-link dropdown-logout"
                      role="menuitem"
                      onClick={handleLogout}
                    >
                      <LogOut size={15} /> Log out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="navbar-auth-btns">
              <Link to="/login" className="btn btn-secondary btn-sm">
                Log in
              </Link>
              <Link to="/signup" className="btn btn-primary btn-sm">
                Sign up
              </Link>
            </div>
          )}
        </nav>

        <button
          type="button"
          className="mobile-menu-btn"
          onClick={() => setDrawerOpen((prev) => !prev)}
          aria-label={drawerOpen ? "Close menu" : "Open menu"}
          aria-expanded={drawerOpen}
        >
          {drawerOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {drawerOpen && (
        <div className="mobile-drawer">
          <form
            onSubmit={handleSearchSubmit}
            className="mobile-search-form"
            role="search"
          >
            <Search size={16} className="navbar-search-icon" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search events, venues or cities"
              placeholder="Search events, venues or cities"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </form>

          <div className="mobile-nav-links">
            <NavLink
              to="/"
              end
              className="mobile-nav-item"
              onClick={() => setDrawerOpen(false)}
            >
              Home
            </NavLink>
            <NavLink
              to="/events"
              className="mobile-nav-item"
              onClick={() => setDrawerOpen(false)}
            >
              Explore
            </NavLink>

            {isAuthenticated ? (
              <>
                <NavLink
                  to="/my-bookings"
                  className="mobile-nav-item"
                  onClick={() => setDrawerOpen(false)}
                >
                  My Bookings
                </NavLink>
                <NavLink
                  to={getDashboardPath(user.role)}
                  className="mobile-nav-item"
                  onClick={() => setDrawerOpen(false)}
                >
                  Dashboard
                </NavLink>
                <div className="mobile-user-summary">
                  <span>{user.name}</span>
                  <span className={`role-pill role-${user.role}`}>
                    {roleLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-secondary btn-full btn-sm"
                >
                  Log out
                </button>
              </>
            ) : (
              <div className="mobile-auth-row">
                <Link
                  to="/login"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setDrawerOpen(false)}
                >
                  Log in
                </Link>
                <Link
                  to="/signup"
                  className="btn btn-primary btn-sm"
                  onClick={() => setDrawerOpen(false)}
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
