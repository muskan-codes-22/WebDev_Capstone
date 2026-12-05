import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  IndianRupee,
  Search,
  Ticket,
  Users,
  Armchair,
} from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import EmptyState from "../components/EmptyState";
import SkeletonCard from "../components/SkeletonCard";
import { useSocket } from "../context/SocketContext";
import { fetchEventAttendees } from "../services/bookingService";

export default function AttendeeManagement() {
  const { eventId } = useParams();
  const [data, setData] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const socketContext = useSocket();
  const socket = socketContext?.socket;

  const loadAttendees = async () => {
    try {
      setLoading(true);
      setError("");
      const result = await fetchEventAttendees(eventId);
      setData(result);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load attendees.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAttendees();
  }, [eventId]);

  useEffect(() => {
    if (!socket) return undefined;

    const handleNotification = (notif) => {
      if (notif?.eventId === eventId) {
        loadAttendees();
      }
    };

    socket.on("bookingNotification", handleNotification);
    return () => {
      socket.off("bookingNotification", handleNotification);
    };
  }, [socket, eventId]);

  if (loading) {
    return (
      <div className="container">
        <SkeletonCard count={2} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="container">
        <div className="card state-card">
          <h2>Unable to load attendees</h2>
          <p className="muted-text">{error}</p>
          <Link to="/organizer/manage-events" className="btn btn-primary">
            Back to manage events
          </Link>
        </div>
      </div>
    );
  }

  const { event, summary, attendees } = data;
  const filteredAttendees = attendees.filter((booking) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      booking.user?.name?.toLowerCase().includes(q) ||
      booking.user?.email?.toLowerCase().includes(q) ||
      booking.ticketCode?.toLowerCase().includes(q)
    );
  });

  return (
    <DashboardLayout
      role="organizer"
      title={`Attendees: ${event.title}`}
      subtitle="Monitor ticket sales, revenue, and attendee ticket codes."
      actions={
        <Link to="/organizer/manage-events" className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} aria-hidden="true" /> Back to events
        </Link>
      }
    >
      <div className="stats-grid-4">
        <div className="card stat-box">
          <div className="stat-box-head">
            <span>Tickets sold</span>
            <Ticket size={18} aria-hidden="true" />
          </div>
          <strong>
            {summary.confirmedTicketsSold} / {event.totalTickets}
          </strong>
        </div>

        <div className="card stat-box">
          <div className="stat-box-head">
            <span>Available seats</span>
            <Armchair size={18} aria-hidden="true" />
          </div>
          <strong>{event.availableTickets}</strong>
        </div>

        <div className="card stat-box">
          <div className="stat-box-head">
            <span>Revenue</span>
            <IndianRupee size={18} aria-hidden="true" />
          </div>
          <strong>Rs. {summary.totalRevenue.toLocaleString("en-IN")}</strong>
        </div>

        <div className="card stat-box">
          <div className="stat-box-head">
            <span>Waitlist</span>
            <Users size={18} aria-hidden="true" />
          </div>
          <strong>{event.waitlistCount}</strong>
        </div>
      </div>

      <div className="card table-section-card">
        <div className="table-toolbar">
          <h2>Attendee list ({filteredAttendees.length})</h2>
          <div className="table-search-box">
            <Search size={15} className="navbar-search-icon" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search attendees"
              placeholder="Search name, email or code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {filteredAttendees.length === 0 ? (
          <EmptyState
            title="No attendees yet"
            description="Bookings for this event will appear here automatically."
            icon={Users}
          />
        ) : (
          <div className="table-scroll">
            <table className="clean-table">
              <thead>
                <tr>
                  <th>Attendee</th>
                  <th>Email</th>
                  <th>Ticket code</th>
                  <th>Qty</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredAttendees.map((booking) => (
                  <tr key={booking._id}>
                    <td>
                      <strong>{booking.user?.name || "N/A"}</strong>
                    </td>
                    <td>{booking.user?.email || "N/A"}</td>
                    <td>
                      <span className="ticket-code-badge">
                        {booking.ticketCode}
                      </span>
                    </td>
                    <td>{booking.quantity}</td>
                    <td>Rs. {booking.totalAmount}</td>
                    <td>
                      <span
                        className={`booking-status-pill ${booking.bookingStatus}`}
                      >
                        {booking.bookingStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
