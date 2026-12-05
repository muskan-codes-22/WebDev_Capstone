import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, MapPin, Ticket } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { getCategoryTheme } from "../assets/eventBanners";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import SkeletonCard from "../components/SkeletonCard";
import {
  cancelBookingById,
  fetchMyBookings,
} from "../services/bookingService";
import { formatEventDate } from "../services/eventService";

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await fetchMyBookings();
      setBookings(data.bookings || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load your booking history."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setError("");
    setMessage("");

    try {
      setCancelling(true);
      const data = await cancelBookingById(cancelTarget._id);
      setMessage(data.message);
      setBookings((prev) =>
        prev.map((item) =>
          item._id === cancelTarget._id
            ? { ...item, bookingStatus: "cancelled" }
            : item
        )
      );
      setCancelTarget(null);
    } catch (err) {
      setError(err.response?.data?.message || "Could not cancel booking.");
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  const filteredBookings = bookings.filter((b) => {
    if (statusFilter === "all") return true;
    return b.bookingStatus === statusFilter;
  });

  return (
    <div className="container">
      <div className="page-head-row">
        <div>
          <h1>Your bookings</h1>
          <p className="muted-text">
            View your event passes, QR codes, and manage cancellations.
          </p>
        </div>

        <div className="status-tabs" role="tablist" aria-label="Filter bookings by status">
          {[
            { id: "all", label: `All (${bookings.length})` },
            {
              id: "confirmed",
              label: `Confirmed (${
                bookings.filter((b) => b.bookingStatus === "confirmed").length
              })`,
            },
            {
              id: "cancelled",
              label: `Cancelled (${
                bookings.filter((b) => b.bookingStatus === "cancelled").length
              })`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`status-tab-btn ${
                statusFilter === tab.id ? "active" : ""
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {loading ? (
        <SkeletonCard count={3} />
      ) : filteredBookings.length === 0 ? (
        <EmptyState
          title={
            statusFilter === "all"
              ? "No bookings yet"
              : `No ${statusFilter} bookings`
          }
          description="Explore upcoming events and book your tickets in seconds."
          icon={Ticket}
          action={
            <Link to="/events" className="btn btn-primary btn-sm">
              Explore events
            </Link>
          }
        />
      ) : (
        <div className="tickets-stack">
          {filteredBookings.map((booking) => {
            const isConfirmed = booking.bookingStatus === "confirmed";
            const eventDatePassed =
              booking.event?.date && new Date(booking.event.date) < new Date();
            const thumbUrl =
              booking.event?.imageUrl ||
              getCategoryTheme(booking.event?.category).defaultImage;

            return (
              <article key={booking._id} className="card ticket-row-card">
                <img
                  src={thumbUrl}
                  alt={booking.event?.title || "Event cover"}
                  className="ticket-thumb"
                  loading="lazy"
                />

                <div className="ticket-row-details">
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

                  <h3>{booking.event?.title || "Event unavailable"}</h3>

                  <div className="ticket-row-meta">
                    <span>
                      <Calendar size={14} aria-hidden="true" />{" "}
                      {formatEventDate(booking.event?.date)}
                    </span>
                    <span>
                      <MapPin size={14} aria-hidden="true" />{" "}
                      {booking.event?.venue}
                    </span>
                  </div>

                  <p className="ticket-row-amount">
                    {booking.quantity} ticket(s) •{" "}
                    <strong>
                      {booking.totalAmount === 0
                        ? "Free"
                        : `Rs. ${booking.totalAmount}`}
                    </strong>
                  </p>

                  <div className="ticket-row-actions">
                    <Link
                      to={`/booking-confirmation/${booking._id}`}
                      className="btn btn-secondary btn-sm"
                    >
                      View ticket
                    </Link>
                    {isConfirmed && !eventDatePassed && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(booking)}
                        className="btn btn-danger btn-sm"
                      >
                        Cancel booking
                      </button>
                    )}
                  </div>
                </div>

                <div className="ticket-row-qr">
                  <QRCodeSVG
                    value={JSON.stringify({
                      ticketCode: booking.ticketCode,
                      bookingId: booking._id,
                    })}
                    size={96}
                    level="M"
                  />
                  <span>Scan pass</span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this booking?"
        message={`Are you sure you want to cancel your booking for "${cancelTarget?.event?.title}" (${cancelTarget?.quantity} ticket(s))? The seats will be released immediately.`}
        confirmLabel="Yes, cancel booking"
        cancelLabel="Keep booking"
        danger={true}
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
