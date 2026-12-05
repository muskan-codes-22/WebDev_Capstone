import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Briefcase,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Cpu,
  LayoutGrid,
  MapPin,
  Music,
  Palette,
  QrCode,
  Search,
  Ticket,
  Trophy,
  Wrench,
} from "lucide-react";
import { getCategoryTheme } from "../assets/eventBanners";
import EmptyState from "../components/EmptyState";
import EventCard from "../components/EventCard";
import SkeletonCard from "../components/SkeletonCard";
import { useSocket } from "../context/SocketContext";
import { fetchEvents, formatEventDate } from "../services/eventService";

const HOME_CATEGORIES = [
  { label: "All", icon: LayoutGrid },
  { label: "Music", icon: Music },
  { label: "Technology", icon: Cpu },
  { label: "Sports", icon: Trophy },
  { label: "Workshop", icon: Wrench },
  { label: "Arts", icon: Palette },
  { label: "Business", icon: Briefcase },
];

export default function Home() {
  const socketContext = useSocket();
  const socket = socketContext?.socket;

  const [events, setEvents] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [slideIndex, setSlideIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadEvents = async () => {
      try {
        setError("");
        const data = await fetchEvents();
        setEvents(data.events || []);
      } catch (err) {
        setEvents([]);
        setError(err.response?.data?.message || "Unable to load events from server.");
      } finally {
        setLoading(false);
      }
    };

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

  const featuredSlides = events.slice(0, 5);
  const safeSlideIndex =
    featuredSlides.length > 0 ? slideIndex % featuredSlides.length : 0;
  const activeSlide = featuredSlides[safeSlideIndex];

  useEffect(() => {
    if (featuredSlides.length <= 1) return undefined;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return undefined;

    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % featuredSlides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [featuredSlides.length]);

  const filteredEvents =
    selectedCategory === "All"
      ? events
      : events.filter((ev) => ev.category === selectedCategory);

  const handlePrevSlide = () => {
    if (featuredSlides.length <= 1) return;
    setSlideIndex((prev) =>
      prev === 0 ? featuredSlides.length - 1 : prev - 1
    );
  };

  const handleNextSlide = () => {
    if (featuredSlides.length <= 1) return;
    setSlideIndex((prev) => (prev + 1) % featuredSlides.length);
  };

  return (
    <div className="home-page">
      {/* Featured Event Carousel Hero */}
      <section className="hero-carousel-section" aria-label="Featured events">
        {activeSlide ? (
          <div className="hero-carousel-frame">
            <img
              src={
                activeSlide.imageUrl ||
                getCategoryTheme(activeSlide.category).defaultImage
              }
              alt={activeSlide.title}
              className="hero-carousel-img"
            />
            <div className="hero-carousel-overlay" />

            <div className="hero-carousel-content container">
              <motion.div
                key={activeSlide._id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="hero-carousel-copy"
              >
                <span className="hero-category-tag">{activeSlide.category}</span>
                <h1>{activeSlide.title}</h1>
                <div className="hero-meta-row">
                  <span>
                    <Calendar size={16} aria-hidden="true" />{" "}
                    {formatEventDate(activeSlide.date)}
                  </span>
                  <span>
                    <MapPin size={16} aria-hidden="true" /> {activeSlide.venue}
                  </span>
                </div>
                <p className="hero-price-line">
                  {activeSlide.price === 0
                    ? "Free entry"
                    : `From Rs. ${activeSlide.price}`}
                </p>

                <div className="hero-btn-row">
                  <Link
                    to={`/events/${activeSlide._id}`}
                    className="btn btn-primary"
                  >
                    Book now
                  </Link>
                  <Link
                    to={`/events/${activeSlide._id}`}
                    className="btn btn-secondary"
                  >
                    View details
                  </Link>
                </div>
              </motion.div>
            </div>

            {featuredSlides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevSlide}
                  className="carousel-nav-btn prev"
                  aria-label="Previous featured event"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  onClick={handleNextSlide}
                  className="carousel-nav-btn next"
                  aria-label="Next featured event"
                >
                  <ChevronRight size={20} />
                </button>

                <div className="carousel-dots" role="tablist" aria-label="Featured slides">
                  {featuredSlides.map((slide, idx) => (
                    <button
                      key={slide._id}
                      type="button"
                      onClick={() => setSlideIndex(idx)}
                      className={`carousel-dot ${
                        idx === safeSlideIndex ? "active" : ""
                      }`}
                      aria-label={`Show slide ${idx + 1}: ${slide.title}`}
                      aria-selected={idx === safeSlideIndex}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="hero-fallback-banner">
            <div className="container">
              <h1>Discover live events around you</h1>
              <p>
                Find concerts, workshops, tech summits, and sports matches — and
                book your seats in seconds.
              </p>
              <Link to="/events" className="btn btn-primary">
                Explore events
              </Link>
            </div>
          </div>
        )}
      </section>

      <div className="container">
        {/* Category Pills */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.3 }}
          className="category-strip-section"
          aria-label="Browse by category"
        >
          <div className="category-pills-row">
            {HOME_CATEGORIES.map(({ label, icon: Icon }) => (
              <button
                key={label}
                type="button"
                onClick={() => setSelectedCategory(label)}
                className={`category-pill-btn ${
                  selectedCategory === label ? "active" : ""
                }`}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </motion.section>

        {/* Upcoming Events Grid */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.3 }}
          className="home-section"
        >
          <div className="section-head">
            <div>
              <h2>Upcoming events</h2>
              <p className="muted-text">
                Live ticket availability across concerts, workshops, and more
              </p>
            </div>
            <Link to="/events" className="section-view-all">
              See all events
            </Link>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {loading ? (
            <SkeletonCard count={4} />
          ) : filteredEvents.length === 0 ? (
            <EmptyState
              title="No upcoming events in this category"
              description="Try selecting All categories or explore all events."
              action={
                <button
                  type="button"
                  onClick={() => setSelectedCategory("All")}
                  className="btn btn-secondary btn-sm"
                >
                  Show all events
                </button>
              }
            />
          ) : (
            <div className="events-grid">
              {filteredEvents.slice(0, 8).map((event) => (
                <EventCard key={event._id} event={event} />
              ))}
            </div>
          )}
        </motion.section>

        {/* How It Works */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.3 }}
          className="home-section"
        >
          <div className="section-head">
            <div>
              <h2>How it works</h2>
              <p className="muted-text">
                Book your seats in three quick steps
              </p>
            </div>
          </div>

          <div className="how-it-works-grid">
            <div className="card how-step-card">
              <div className="how-step-icon" aria-hidden="true">
                <Search size={22} />
              </div>
              <span className="how-step-num">Step 1</span>
              <h3>Find</h3>
              <p>
                Browse upcoming events, filter by category or price, and check
                real-time seat availability.
              </p>
            </div>

            <div className="card how-step-card">
              <div className="how-step-icon" aria-hidden="true">
                <Ticket size={22} />
              </div>
              <span className="how-step-num">Step 2</span>
              <h3>Book</h3>
              <p>
                Pick your ticket quantity, confirm securely, and receive an
                instant email confirmation.
              </p>
            </div>

            <div className="card how-step-card">
              <div className="how-step-icon" aria-hidden="true">
                <QrCode size={22} />
              </div>
              <span className="how-step-num">Step 3</span>
              <h3>Get your QR pass</h3>
              <p>
                Access your unique ticket code and QR pass anytime in Your
                bookings for easy venue entry.
              </p>
            </div>
          </div>
        </motion.section>
      </div>
    </div>
  );
}
