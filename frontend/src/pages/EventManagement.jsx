import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Search, Trash2 } from "lucide-react";
import ConfirmDialog from "../components/ConfirmDialog";
import DashboardLayout from "../components/DashboardLayout";
import EmptyState from "../components/EmptyState";
import SkeletonCard from "../components/SkeletonCard";
import { fetchAdminEvents } from "../services/adminService";
import {
  deleteExistingEvent,
  formatEventDate,
} from "../services/eventService";

export default function EventManagement() {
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
        setLoading(true);
        const data = await fetchAdminEvents();
        setEvents(data.events || []);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load events.");
      } finally {
        setLoading(false);
      }
    };

    loadEvents();
  }, []);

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

  const filteredEvents = events.filter((ev) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      ev.title?.toLowerCase().includes(q) ||
      ev.category?.toLowerCase().includes(q) ||
      ev.organizer?.name?.toLowerCase().includes(q)
    );
  });

  return (
    <DashboardLayout
      role="admin"
      title="Events"
      subtitle="Review and moderate all events published on EventEase."
    >
      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="card table-section-card">
        <div className="table-toolbar">
          <h2>All events ({filteredEvents.length})</h2>
          <div className="table-search-box">
            <Search size={15} className="navbar-search-icon" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search all events"
              placeholder="Search title, category or organizer..."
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
            description="No events match your current search."
            icon={Calendar}
          />
        ) : (
          <div className="table-scroll">
            <table className="clean-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Category</th>
                  <th>Organizer</th>
                  <th>Date</th>
                  <th>Seats left</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEvents.map((ev) => (
                  <tr key={ev._id}>
                    <td>
                      <strong>{ev.title}</strong>
                      <div className="table-subtext">{ev.venue}</div>
                    </td>
                    <td>{ev.category}</td>
                    <td>{ev.organizer?.name || "N/A"}</td>
                    <td>{formatEventDate(ev.date)}</td>
                    <td>
                      {ev.availableTickets} / {ev.totalTickets}
                    </td>
                    <td>
                      <div className="table-actions">
                        <Link
                          to={`/events/${ev._id}`}
                          className="btn btn-secondary btn-sm"
                        >
                          View
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ev)}
                          className="btn btn-danger btn-sm"
                          aria-label={`Delete ${ev.title}`}
                        >
                          <Trash2 size={14} aria-hidden="true" /> Delete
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
        message={`Delete "${deleteTarget?.title}"? This removes all bookings linked to it.`}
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
