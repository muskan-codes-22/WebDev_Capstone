import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { MapPin } from "lucide-react";
import { getCategoryTheme, getDateBadgeParts } from "../assets/eventBanners";
import { formatEventDate } from "../services/eventService";

export default function EventCard({ event }) {
  const isSoldOut = event.availableTickets === 0;
  const isLowSeats = !isSoldOut && event.availableTickets < 20;
  const theme = getCategoryTheme(event.category);
  const { month, day } = getDateBadgeParts(event.date);
  const bannerImage = event.imageUrl || theme.defaultImage;

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.18 }}
      className="card event-card"
    >
      <Link to={`/events/${event._id}`} className="event-card-link">
        <div className="event-card-media">
          <img
            src={bannerImage}
            alt={event.title}
            className="event-card-img"
            loading="lazy"
          />
          <span className="event-date-chip">
            <span className="date-chip-month">{month}</span>
            <span className="date-chip-day">{day}</span>
          </span>

          {isSoldOut ? (
            <span className="seat-alert-badge soldout">Sold out</span>
          ) : isLowSeats ? (
            <span className="seat-alert-badge warning">
              Only {event.availableTickets} left
            </span>
          ) : null}
        </div>

        <div className="event-card-body">
          <div className="event-card-meta-top">
            <span className="event-cat-label">{event.category}</span>
            <span className="event-time-label">
              {formatEventDate(event.date)}
            </span>
          </div>

          <h3 className="event-card-title">{event.title}</h3>

          <p className="event-card-venue">
            <MapPin size={14} aria-hidden="true" />
            <span>{event.venue}</span>
          </p>

          <div className="event-card-footer">
            <span className="event-price-text">
              {event.price === 0 ? "Free" : `From Rs. ${event.price}`}
            </span>
            <span className="event-card-cta">
              {isSoldOut ? "Join waitlist" : "Book now"}
            </span>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
