import { Link } from "react-router-dom";
import { Ticket } from "lucide-react";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Link to="/" className="brand-wordmark brand-wordmark-light">
            <span className="brand-icon-wrap" aria-hidden="true">
              <Ticket size={18} />
            </span>
            <span>
              Event<strong>Ease</strong>
            </span>
          </Link>
          <p>
            Discover live concerts, workshops, tech conferences, and sports
            around you. Simple booking, instant QR tickets, and real-time seat
            availability.
          </p>
        </div>

        <div className="footer-col">
          <h4>Explore</h4>
          <Link to="/events">All events</Link>
          <Link to="/events?category=Music">Music &amp; concerts</Link>
          <Link to="/events?category=Technology">Technology</Link>
          <Link to="/events?category=Workshop">Workshops</Link>
        </div>

        <div className="footer-col">
          <h4>Account</h4>
          <Link to="/login">Log in</Link>
          <Link to="/signup">Sign up</Link>
          <Link to="/my-bookings">Your bookings</Link>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} EventEase. All rights reserved.</span>
        <span>Event Management &amp; Ticket Booking Platform</span>
      </div>
    </footer>
  );
}
