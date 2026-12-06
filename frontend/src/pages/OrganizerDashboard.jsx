import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Calendar,
  CalendarClock,
  IndianRupee,
  Plus,
  Search,
  Ticket,
  Trash2,
  Users,
} from "lucide-react";
import ConfirmDialog from "../components/ConfirmDialog";
import DashboardLayout from "../components/DashboardLayout";
import EmptyState from "../components/EmptyState";
import SkeletonCard from "../components/SkeletonCard";
import { useAuth } from "../context/AuthContext";
import {
  deleteExistingEvent,
  fetchOrganizerEvents,
  formatEventDate,
} from "../services/eventService";

const AnalyticsCharts = lazy(() => import("../components/AnalyticsCharts"));

export default function OrganizerDashboard() {
  const { user, isNewSignup } = useAuth();
  const location = useLocation();
  const isNewUser = Boolean(location.state?.isNewUser || isNewSignup);
  const [events, setEvents] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const loadEvents = async () => {
      try {
        const data = await fetchOrganizerEvents();
        setEvents(data.events || []);
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to load organizer stats."
        );
      } finally {
        setLoading(false);
      }
    };

    loadEvents();
  }, []);

  const totalSeats = events.reduce((sum, ev) => sum + ev.totalTickets, 0);
  const totalAvailable = events.reduce(
    (sum, ev) => sum + ev.availableTickets,
    0
  );
  const totalSold = totalSeats - totalAvailable;
  const estimatedRevenue = events.reduce(
    (sum, ev) => sum + (ev.totalTickets - ev.availableTickets) * ev.price,
    0
  );
  const upcomingCount = events.filter(
    (ev) => new Date(ev.date) >= new Date()
  ).length;

  const barData = events.slice(0, 6).map((ev) => ({
    name: ev.title.length > 14 ? `${ev.title.slice(0, 14)}…` : ev.title,
    sold: ev.totalTickets - ev.availableTickets,
  }));

  const lineData = events.slice(0, 6).map((ev) => ({
    name: ev.title.length > 14 ? `${ev.title.slice(0, 14)}…` : ev.title,
    revenue: (ev.totalTickets - ev.availableTickets) * ev.price,
  }));

  const filteredEvents = events.filter((ev) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      ev.title.toLowerCase().includes(q) ||
      ev.category.toLowerCase().includes(q) ||
      ev.venue.toLowerCase().includes(q)
    );
  });

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setError("");
    setMessage("");
    try {
      setDeleting(true);
      const data = await deleteExistingEvent(deleteTarget._id);
      setEvents((prev) => prev.filter((ev) => ev._id !== deleteTarget._id));
      setMessage(data.message);
      setDeleteTarget(null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete event.");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      role="organizer"
      title={
        isNewUser
          ? `Welcome to EventEase, ${user?.name}!`
          : `Welcome back, ${user?.name}`
      }
      subtitle={
        isNewUser
          ? "Your organizer studio is ready — create your first event and track ticket sales live."
          : "Track ticket sales, revenue, and manage your upcoming events."
      }
      actions={
        <Link to="/organizer/create-event" className="btn btn-primary btn-sm">
          <Plus size={16} aria-hidden="true" /> Create event
        </Link>
      }
    >
      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="stats-grid-4">
        <div className="card stat-box">
          <div className="stat-box-head">
            <span>Total events</span>
            <Calendar size={18} aria-hidden="true" />
          </div>
          <strong>{events.length}</strong>
        </div>

        <div className="card stat-box">
          <div className="stat-box-head">
            <span>Tickets sold</span>
            <Ticket size={18} aria-hidden="true" />
          </div>
          <strong>{totalSold}</strong>
        </div>

        <div className="card stat-box">
          <div className="stat-box-head">
            <span>Revenue</span>
            <IndianRupee size={18} aria-hidden="true" />
          </div>
          <strong>Rs. {estimatedRevenue.toLocaleString("en-IN")}</strong>
        </div>

        <div className="card stat-box">
          <div className="stat-box-head">
            <span>Upcoming</span>
            <CalendarClock size={18} aria-hidden="true" />
          </div>
          <strong>{upcomingCount}</strong>
        </div>
      </div>

      {(barData.length > 0 || lineData.length > 0) && (
        <Suspense fallback={<SkeletonCard count={2} />}>
          <AnalyticsCharts
            barData={barData}
            barDataKey="sold"
            barTitle="Tickets sold by event"
            lineData={lineData}
            lineDataKey="revenue"
            lineTitle="Revenue by event (Rs.)"
          />
        </Suspense>
      )}

      <div className="card table-section-card">
        <div className="table-toolbar">
          <h2>Your events</h2>
          <div className="table-search-box">
            <Search size={15} className="navbar-search-icon" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search your events"
              placeholder="Search events..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <SkeletonCard count={2} />
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            title="No events found"
            description="Create a new event or clear your search filter."
            action={
              <Link
                to="/organizer/create-event"
                className="btn btn-primary btn-sm"
              >
                Create event
              </Link>
            }
          />
        ) : (
          <div className="table-scroll">
            <table className="clean-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Price</th>
                  <th>Remaining</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEvents.map((ev) => (
                  <tr key={ev._id}>
                    <td>
                      <strong>{ev.title}</strong>
                    </td>
                    <td>{ev.category}</td>
                    <td>{formatEventDate(ev.date)}</td>
                    <td>{ev.price === 0 ? "Free" : `Rs. ${ev.price}`}</td>
                    <td>
                      {ev.availableTickets} / {ev.totalTickets}
                    </td>
                    <td>
                      <div className="table-actions">
                        <Link
                          to={`/organizer/events/${ev._id}/attendees`}
                          className="btn btn-secondary btn-sm"
                        >
                          <Users size={14} aria-hidden="true" /> Attendees
                        </Link>
                        <Link
                          to="/organizer/manage-events"
                          className="btn btn-ghost btn-sm"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ev)}
                          className="btn btn-danger btn-sm"
                          aria-label={`Delete ${ev.title}`}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete event?"
        message={`Delete "${deleteTarget?.title}"? All linked bookings will also be removed.`}
        confirmLabel="Delete event"
        cancelLabel="Cancel"
        danger={true}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
