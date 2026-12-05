import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import { getCategoryTheme } from "../assets/eventBanners";
import ConfirmDialog from "../components/ConfirmDialog";
import DashboardLayout from "../components/DashboardLayout";
import EmptyState from "../components/EmptyState";
import SkeletonCard from "../components/SkeletonCard";
import { useSocket } from "../context/SocketContext";
import {
  deleteExistingEvent,
  EVENT_CATEGORIES,
  fetchOrganizerEvents,
  formatEventDate,
  updateExistingEvent,
} from "../services/eventService";

const toLocalDateTimeInput = (isoString) => {
  if (!isoString) return "";
  const date = new Date(isoString);
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
};

export default function ManageEvents() {
  const [events, setEvents] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editErrors, setEditErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const socketContext = useSocket();
  const socket = socketContext?.socket;

  const loadEvents = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await fetchOrganizerEvents();
      setEvents(data.events || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load your events.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    if (!socket) return undefined;

    const handleAvailabilityUpdate = ({ eventId, availableTickets }) => {
      setEvents((prev) =>
        prev.map((ev) =>
          ev._id === eventId ? { ...ev, availableTickets } : ev
        )
      );
    };

    socket.on("ticketAvailabilityUpdated", handleAvailabilityUpdate);
    return () => {
      socket.off("ticketAvailabilityUpdated", handleAvailabilityUpdate);
    };
  }, [socket]);

  const startEditing = (event) => {
    setError("");
    setMessage("");
    setEditErrors({});
    setEditingId(event._id);
    setEditForm({
      title: event.title,
      description: event.description,
      category: event.category,
      date: toLocalDateTimeInput(event.date),
      venue: event.venue,
      price: String(event.price),
      totalTickets: String(event.totalTickets),
      imageUrl: event.imageUrl || "",
    });
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    const errs = {};
    if (!editForm.title?.trim()) errs.title = "Title is required.";
    if (!editForm.description?.trim()) {
      errs.description = "Description is required.";
    }
    if (!editForm.venue?.trim()) errs.venue = "Venue is required.";
    if (Number(editForm.price) < 0) errs.price = "Price cannot be negative.";
    if (Number(editForm.totalTickets) < 1) {
      errs.totalTickets = "Total tickets must be at least 1.";
    }
    setEditErrors(errs);
    if (Object.keys(errs).length > 0) return;

    try {
      setSaving(true);
      const data = await updateExistingEvent(editingId, {
        ...editForm,
        price: Number(editForm.price),
        totalTickets: Number(editForm.totalTickets),
      });
      setEvents((prev) =>
        prev.map((ev) => (ev._id === editingId ? data.event : ev))
      );
      setMessage(data.message);
      setEditingId(null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update event.");
    } finally {
      setSaving(false);
    }
  };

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
      ev.title.toLowerCase().includes(q) ||
      ev.category.toLowerCase().includes(q) ||
      ev.venue.toLowerCase().includes(q)
    );
  });

  const editPreviewUrl =
    editForm.imageUrl?.trim() ||
    getCategoryTheme(editForm.category).defaultImage;

  return (
    <DashboardLayout
      role="organizer"
      title="Manage events"
      subtitle="Edit event details, monitor seat availability, or inspect attendees."
      actions={
        <Link to="/organizer/create-event" className="btn btn-primary btn-sm">
          <Plus size={16} aria-hidden="true" /> Create event
        </Link>
      }
    >
      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {editingId && (
        <div className="card edit-event-card">
          <h3>Edit event</h3>
          <form onSubmit={handleEditSave} className="stack-form" noValidate>
            <div className="form-field">
              <label htmlFor="edit-title">Title</label>
              <input
                id="edit-title"
                type="text"
                value={editForm.title}
                onChange={(e) =>
                  setEditForm((p) => ({ ...p, title: e.target.value }))
                }
              />
              {editErrors.title && (
                <span className="field-error">{editErrors.title}</span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="edit-desc">Description</label>
              <textarea
                id="edit-desc"
                rows="3"
                value={editForm.description}
                onChange={(e) =>
                  setEditForm((p) => ({ ...p, description: e.target.value }))
                }
              />
              {editErrors.description && (
                <span className="field-error">{editErrors.description}</span>
              )}
            </div>

            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="edit-cat">Category</label>
                <select
                  id="edit-cat"
                  value={editForm.category}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, category: e.target.value }))
                  }
                >
                  {EVENT_CATEGORIES.filter((c) => c !== "All").map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="edit-date">Date &amp; time</label>
                <input
                  id="edit-date"
                  type="datetime-local"
                  value={editForm.date}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, date: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="edit-venue">Venue</label>
              <input
                id="edit-venue"
                type="text"
                value={editForm.venue}
                onChange={(e) =>
                  setEditForm((p) => ({ ...p, venue: e.target.value }))
                }
              />
              {editErrors.venue && (
                <span className="field-error">{editErrors.venue}</span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="edit-img">Cover image URL (optional)</label>
              <input
                id="edit-img"
                type="url"
                placeholder="https://example.com/event-banner.jpg"
                value={editForm.imageUrl}
                onChange={(e) =>
                  setEditForm((p) => ({ ...p, imageUrl: e.target.value }))
                }
              />
              <div className="image-preview-box">
                <img
                  src={editPreviewUrl}
                  alt="Cover preview"
                  onError={(e) => {
                    e.currentTarget.src = getCategoryTheme(
                      editForm.category
                    ).defaultImage;
                  }}
                />
                <span className="muted-text">Cover preview</span>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="edit-price">Price (Rs.)</label>
                <input
                  id="edit-price"
                  type="number"
                  min="0"
                  value={editForm.price}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, price: e.target.value }))
                  }
                />
                {editErrors.price && (
                  <span className="field-error">{editErrors.price}</span>
                )}
              </div>
              <div className="form-field">
                <label htmlFor="edit-tickets">Total tickets</label>
                <input
                  id="edit-tickets"
                  type="number"
                  min="1"
                  value={editForm.totalTickets}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, totalTickets: e.target.value }))
                  }
                />
                {editErrors.totalTickets && (
                  <span className="field-error">{editErrors.totalTickets}</span>
                )}
              </div>
            </div>

            <div className="table-actions">
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setEditingId(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card table-section-card">
        <div className="table-toolbar">
          <h2>Published events ({filteredEvents.length})</h2>
          <div className="table-search-box">
            <Search size={15} className="navbar-search-icon" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search published events"
              placeholder="Search events..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <SkeletonCard count={3} />
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            title="No events found"
            description="Publish your first event to start selling tickets."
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
                  <th>Date</th>
                  <th>Price</th>
                  <th>Seats left</th>
                  <th>Waitlist</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEvents.map((event) => (
                  <tr key={event._id}>
                    <td>
                      <strong>{event.title}</strong>
                      <div className="table-subtext">{event.venue}</div>
                    </td>
                    <td>{formatEventDate(event.date)}</td>
                    <td>
                      {event.price === 0 ? "Free" : `Rs. ${event.price}`}
                    </td>
                    <td>
                      {event.availableTickets} / {event.totalTickets}
                    </td>
                    <td>{event.waitlist?.length || 0}</td>
                    <td>
                      <div className="table-actions">
                        <Link
                          to={`/organizer/events/${event._id}/attendees`}
                          className="btn btn-secondary btn-sm"
                        >
                          <Users size={14} aria-hidden="true" /> Attendees
                        </Link>
                        <button
                          type="button"
                          onClick={() => startEditing(event)}
                          className="btn btn-secondary btn-sm"
                          aria-label={`Edit ${event.title}`}
                        >
                          <Pencil size={14} aria-hidden="true" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(event)}
                          className="btn btn-danger btn-sm"
                          aria-label={`Delete ${event.title}`}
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
        message={`Delete "${deleteTarget?.title}"? This will also remove all bookings for this event.`}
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
