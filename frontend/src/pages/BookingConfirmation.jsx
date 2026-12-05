import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import SkeletonCard from "../components/SkeletonCard";
import { fetchBookingById } from "../services/bookingService";
import { formatEventDate } from "../services/eventService";

export default function BookingConfirmation() {
  const { id } = useParams();
  const location = useLocation();

  const [booking, setBooking] = useState(location.state?.booking || null);
  const emailPreviewUrl = location.state?.emailPreviewUrl || null;
  const [loading, setLoading] = useState(!location.state?.booking);
  const [error, setError] = useState("");

  useEffect(() => {
    if (booking) return;

    const loadBooking = async () => {
      try {
        setLoading(true);
        const data = await fetchBookingById(id);
        setBooking(data.booking);
      } catch (err) {
        setError(
          err.response?.data?.message || "Could not load booking confirmation."
        );
      } finally {
        setLoading(false);
      }
    };

    loadBooking();
  }, [id, booking]);

  if (loading) {
    return (
      <div className="container">
        <SkeletonCard count={1} />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="container">
        <div className="card state-card">
          <h2>Booking not found</h2>
          <p className="muted-text">
            {error || "Unable to display ticket confirmation."}
          </p>
          <Link to="/my-bookings" className="btn btn-primary">
            Go to your bookings
          </Link>
        </div>
      </div>
    );
  }

  const qrValue = JSON.stringify({
    ticketCode: booking.ticketCode,
    bookingId: booking._id,
    event: booking.event?.title,
  });

  return (
    <div className="container">
      <div className="card confirmation-page-card">
        <div className="confirmation-top-banner">
          <div className="confirm-check-circle" aria-hidden="true">
            <CheckCircle2 size={28} />
          </div>
          <div>
            <span
              className={`booking-status-pill ${booking.bookingStatus}`}
            >
              {booking.bookingStatus}
            </span>
            <h1>Your ticket pass</h1>
            <p className="muted-text">
              Confirmation sent to your email. Show this QR code at the venue.
            </p>
          </div>
        </div>

        <div className="confirmation-body-grid">
          <div className="confirmation-details-grid">
            <div className="highlight-box">
              <span className="highlight-label">Ticket code</span>
              <strong className="ticket-code-text">{booking.ticketCode}</strong>
            </div>
            <div className="highlight-box">
              <span className="highlight-label">Booking ID</span>
              <strong>{booking._id}</strong>
            </div>
            <div className="highlight-box">
              <span className="highlight-label">Event</span>
              <strong>{booking.event?.title}</strong>
            </div>
            <div className="highlight-box">
              <span className="highlight-label">Date &amp; time</span>
              <strong>{formatEventDate(booking.event?.date)}</strong>
            </div>
            <div className="highlight-box">
              <span className="highlight-label">Venue</span>
              <strong>{booking.event?.venue}</strong>
            </div>
            <div className="highlight-box">
              <span className="highlight-label">Tickets &amp; total</span>
              <strong>
                {booking.quantity} ticket(s) •{" "}
                {booking.totalAmount === 0
                  ? "Free"
                  : `Rs. ${booking.totalAmount}`}
              </strong>
            </div>
          </div>

          <div className="confirmation-qr-panel">
            <QRCodeSVG value={qrValue} size={160} level="M" />
            <span className="ticket-code-text">{booking.ticketCode}</span>
            <p className="muted-text">Scan at venue entrance</p>
          </div>
        </div>

        {emailPreviewUrl && (
          <div className="alert alert-success">
            Confirmation email sent!{" "}
            <a
              href={emailPreviewUrl}
              target="_blank"
              rel="noreferrer"
              style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
            >
              Preview email <ExternalLink size={14} />
            </a>
          </div>
        )}

        <div className="confirmation-footer-actions">
          <Link to="/my-bookings" className="btn btn-primary">
            Your bookings
          </Link>
          <Link to="/events" className="btn btn-secondary">
            Explore more events
          </Link>
        </div>
      </div>
    </div>
  );
}
