import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CheckCircle2, Layers, Ticket } from "lucide-react";
import EmptyState from "../components/EmptyState";
import SkeletonCard from "../components/SkeletonCard";
import { useAuth } from "../context/AuthContext";
import { fetchMyBookings } from "../services/bookingService";
import { formatEventDate } from "../services/eventService";

export default function UserDashboard() {
  const { user, isNewSignup } = useAuth();
  const location = useLocation();
  const isNewUser = Boolean(location.state?.isNewUser || isNewSignup);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadStats = async () => {
      try {
        const data = await fetchMyBookings();
        setBookings(data.bookings || []);
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to load dashboard summary."
        );
      } finally {
        setLoading(false);
      }
    };

    loadStats();
  }, []);

  const confirmedBookings = bookings.filter(
    (b) => b.bookingStatus === "confirmed"
  );
  const totalTickets = confirmedBookings.reduce(
    (sum, b) => sum + b.quantity,
    0
  );

  return (
    <div className="container">
      <div className="page-head-row">
        <div>
          <h1>
            {isNewUser
              ? `Welcome to EventEase, ${user?.name}!`
              : `Welcome back, ${user?.name}`}
          </h1>
          <p className="muted-text">
            {isNewUser
              ? "Your account is ready — explore upcoming events and book your first ticket."
              : user?.email}
          </p>
        </div>
        <div className="dashboard-head-actions">
          <Link to="/events" className="btn btn-primary btn-sm">
            Explore events
          </Link>
          <Link to="/my-bookings" className="btn btn-secondary btn-sm">
            Your bookings
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="stats-grid-3">
        <div className="card stat-box">
          <div className="stat-box-head">
            <span>Total bookings</span>
            <Layers size={18} aria-hidden="true" />
          </div>
          <strong>{bookings.length}</strong>
        </div>

        <div className="card stat-box">
          <div className="stat-box-head">
            <span>Confirmed</span>
            <CheckCircle2 size={18} aria-hidden="true" />
          </div>
          <strong>{confirmedBookings.length}</strong>
        </div>

        <div className="card stat-box">
          <div className="stat-box-head">
            <span>Active tickets</span>
            <Ticket size={18} aria-hidden="true" />
          </div>
          <strong>{totalTickets}</strong>
        </div>
      </div>

      <div className="section-head" style={{ marginTop: "2rem" }}>
        <div>
          <h2>Recent bookings</h2>
          <p className="muted-text">Quick access to your latest passes</p>
        </div>
        <Link to="/my-bookings" className="section-view-all">
          View all
        </Link>
      </div>

      {loading ? (
        <SkeletonCard count={2} />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          description="Discover upcoming events and reserve your first tickets."
          icon={Ticket}
          action={
            <Link to="/events" className="btn btn-primary btn-sm">
              Browse events
            </Link>
          }
        />
      ) : (
        <div className="tickets-stack">
          {bookings.slice(0, 3).map((booking) => (
            <div key={booking._id} className="card simple-booking-row">
              <div>
                <div className="ticket-row-badges">
                  <span
                    className={`booking-status-pill ${booking.bookingStatus}`}
                  >
                    {booking.bookingStatus}
                  </span>
                  <span className="ticket-code-badge">
                    {booking.ticketCode}
                  </span>
                </div>
                <h3>{booking.event?.title}</h3>
                <p className="muted-text">
                  {formatEventDate(booking.event?.date)} • {booking.quantity}{" "}
                  ticket(s)
                </p>
              </div>
              <Link
                to={`/booking-confirmation/${booking._id}`}
                className="btn btn-secondary btn-sm"
              >
                View ticket
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
