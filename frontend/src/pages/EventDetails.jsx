import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Eye,
  Heart,
  Link2,
  MapPin,
  Minus,
  Navigation,
  Plus,
  QrCode,
  RotateCcw,
  Share2,
  ShieldCheck,
  Star,
  Tag,
  User,
  X,
} from "lucide-react";
import { getCategoryTheme } from "../assets/eventBanners";
import EmptyState from "../components/EmptyState";
import EventCard from "../components/EventCard";
import SkeletonCard from "../components/SkeletonCard";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import {
  createBooking,
  validateBookingCoupon,
} from "../services/bookingService";
import {
  fetchEventById,
  fetchEventReviews,
  fetchSimilarEvents,
  fetchWishlist,
  formatEventDate,
  joinEventWaitlist,
  leaveEventWaitlist,
  submitEventReview,
  toggleWishlistEvent,
} from "../services/eventService";

const buildGoogleCalendarUrl = (ev) => {
  if (!ev?.date) return "https://calendar.google.com";
  const start = new Date(ev.date);
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  const fmt = (d) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: ev.title,
    dates: `${fmt(start)}/${fmt(end)}`,
    details: ev.description || "",
    location: ev.venue || "",
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

export default function EventDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const socketContext = useSocket();
  const socket = socketContext?.socket;

  const [event, setEvent] = useState(null);
  const [organizerEventCount, setOrganizerEventCount] = useState(1);
  const [activeTab, setActiveTab] = useState("about");
  const [quantity, setQuantity] = useState(1);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [liveToast, setLiveToast] = useState("");

  // Wishlist & Share
  const [isSaved, setIsSaved] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Live Socket.IO viewers
  const [viewerCount, setViewerCount] = useState(1);

  // Coupons
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);

  // Reviews & Similar Events
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState("");

  const [similarEvents, setSimilarEvents] = useState([]);
  const [similarLoading, setSimilarLoading] = useState(true);

  // FAQs Accordion
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  // Booking modal
  const [confirmationModal, setConfirmationModal] = useState(null);

  const loadEvent = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await fetchEventById(id);
      setEvent(data.event);
      setOrganizerEventCount(data.organizerEventCount || 1);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load event details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setActiveTab("about");
    setQuantity(1);
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError("");
    setReviewError("");
    setReviewSuccess("");
    loadEvent();
  }, [id]);

  // Fetch reviews & similar events asynchronously
  useEffect(() => {
    let active = true;

    const loadExtras = async () => {
      setReviewsLoading(true);
      setSimilarLoading(true);

      try {
        const revData = await fetchEventReviews(id);
        if (active) {
          setReviews(revData.reviews || []);
          setAverageRating(revData.averageRating || 0);
        }
      } catch {
        if (active) setReviews([]);
      } finally {
        if (active) setReviewsLoading(false);
      }

      try {
        const simData = await fetchSimilarEvents(id);
        if (active) setSimilarEvents(simData.events || []);
      } catch {
        if (active) setSimilarEvents([]);
      } finally {
        if (active) setSimilarLoading(false);
      }
    };

    loadExtras();
    return () => {
      active = false;
    };
  }, [id]);

  // Check if user already saved this event
  useEffect(() => {
    if (!isAuthenticated) {
      setIsSaved(false);
      return;
    }

    const checkSaved = async () => {
      try {
        const data = await fetchWishlist();
        setIsSaved((data.savedEvents || []).includes(id));
      } catch {
        setIsSaved(false);
      }
    };

    checkSaved();
  }, [isAuthenticated, id]);

  // Socket.IO: live ticket availability + live viewer counter per event room
  useEffect(() => {
    if (!socket || !id) return undefined;

    socket.emit("joinEventRoom", id);

    const handleAvailabilityUpdate = ({ eventId, availableTickets }) => {
      if (eventId === id) {
        setEvent((prev) => (prev ? { ...prev, availableTickets } : prev));
        setLiveToast(
          availableTickets === 0
            ? "Tickets just sold out for this event."
            : `Live update: ${availableTickets} ticket${
                availableTickets === 1 ? "" : "s"
              } left`
        );
      }
    };

    const handleViewerCount = ({ eventId, count }) => {
      if (eventId === id) {
        setViewerCount(Math.max(1, count));
      }
    };

    socket.on("ticketAvailabilityUpdated", handleAvailabilityUpdate);
    socket.on("eventViewerCount", handleViewerCount);

    return () => {
      socket.emit("leaveEventRoom", id);
      socket.off("ticketAvailabilityUpdated", handleAvailabilityUpdate);
      socket.off("eventViewerCount", handleViewerCount);
    };
  }, [socket, id]);

  useEffect(() => {
    if (!liveToast) return undefined;
    const timer = setTimeout(() => setLiveToast(""), 4500);
    return () => clearTimeout(timer);
  }, [liveToast]);

  const isOnWaitlist = Boolean(
    event?.waitlist?.some((member) => {
      const memberId = typeof member === "string" ? member : member._id;
      return memberId === user?.id;
    })
  );

  const handleToggleSave = async () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    try {
      const data = await toggleWishlistEvent(event._id);
      setIsSaved(data.saved);
      setLiveToast(data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update saved events.");
    }
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setLiveToast("Event link copied to clipboard!");
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setLiveToast("Copy the URL from your browser address bar.");
    }
  };

  const handleApplyCoupon = async () => {
    setCouponError("");
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    if (!couponInput.trim()) {
      setCouponError("Please enter a coupon code.");
      return;
    }

    const subtotal = (event?.price || 0) * Number(quantity || 1);
    if (subtotal === 0) {
      setCouponError("Coupons only apply to paid tickets.");
      return;
    }

    try {
      setCouponLoading(true);
      const data = await validateBookingCoupon(couponInput, subtotal);
      setAppliedCoupon(data);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.response?.data?.message || "Invalid coupon code.");
    } finally {
      setCouponLoading(false);
    }
  };

  const handleBookTickets = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    const qty = Number(quantity);
    if (qty > 6) {
      setError("Maximum 6 tickets allowed per booking.");
      return;
    }

    try {
      setActionLoading(true);
      const data = await createBooking(
        event._id,
        qty,
        appliedCoupon?.code || ""
      );
      setEvent((prev) =>
        prev
          ? {
              ...prev,
              availableTickets:
                typeof data.updatedAvailableTickets === "number"
                  ? data.updatedAvailableTickets
                  : Math.max(0, prev.availableTickets - qty),
            }
          : prev
      );
      setConfirmationModal({
        booking: data.booking,
        emailPreviewUrl: data.emailPreviewUrl,
      });
    } catch (err) {
      setError(
        err.response?.data?.message || "Booking failed. Please try again."
      );
      loadEvent();
    } finally {
      setActionLoading(false);
    }
  };

  const handleWaitlistToggle = async () => {
    setError("");
    setMessage("");

    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    try {
      setActionLoading(true);
      if (isOnWaitlist) {
        const data = await leaveEventWaitlist(event._id);
        setMessage(data.message);
      } else {
        const data = await joinEventWaitlist(event._id);
        setMessage(data.message);
      }
      await loadEvent();
    } catch (err) {
      setError(err.response?.data?.message || "Waitlist action failed.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setReviewError("");
    setReviewSuccess("");

    if (!reviewComment.trim()) {
      setReviewError("Please write a short comment before submitting.");
      return;
    }

    try {
      setReviewSubmitting(true);
      const data = await submitEventReview(event._id, {
        rating: Number(reviewRating),
        comment: reviewComment.trim(),
      });
      setReviews((prev) => [data.review, ...prev]);
      setAverageRating(data.averageRating);
      setReviewComment("");
      setReviewSuccess(data.message);
    } catch (err) {
      setReviewError(
        err.response?.data?.message || "Could not submit your review."
      );
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <SkeletonCard count={1} />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="container">
        <div className="card state-card">
          <h2>Event not found</h2>
          <p className="muted-text">
            {error || "This event may have been removed."}
          </p>
          <Link to="/events" className="btn btn-primary">
            Back to events
          </Link>
        </div>
      </div>
    );
  }

  const isSoldOut = event.availableTickets === 0;
  const maxBookable = Math.min(6, event.availableTickets);
  const safeQuantity = isSoldOut
    ? 1
    : Math.min(Math.max(1, Number(quantity) || 1), maxBookable);

  const theme = getCategoryTheme(event.category);
  const bannerImage = event.imageUrl || theme.defaultImage;

  const subtotal = event.price * safeQuantity;
  const platformFee = subtotal > 0 ? Math.round(subtotal * 0.05) : 0;
  const discountAmount = appliedCoupon
    ? Math.min(appliedCoupon.discount || 0, subtotal)
    : 0;
  const finalTotal = Math.max(0, subtotal + platformFee - discountAmount);

  const percentLeft =
    event.totalTickets > 0
      ? Math.round((event.availableTickets / event.totalTickets) * 100)
      : 0;
  const progressTone = isSoldOut
    ? "soldout"
    : percentLeft > 50
    ? "green"
    : percentLeft >= 20
    ? "amber"
    : "red";
  const isSellingFast = !isSoldOut && percentLeft < 50;

  const eventDateObj = new Date(event.date);
  const msDiff = eventDateObj.getTime() - Date.now();
  const daysLeft = Math.ceil(msDiff / (1000 * 60 * 60 * 24));
  const isPastEvent = msDiff < 0;
  const countdownText = isPastEvent
    ? "Event ended"
    : daysLeft <= 0
    ? "Starts today"
    : daysLeft === 1
    ? "Starts in 1 day"
    : `Starts in ${daysLeft} days`;

  const mapEmbedUrl =
    event.mapUrl ||
    `https://maps.google.com/maps?q=${encodeURIComponent(
      event.venue
    )}&output=embed`;
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    event.venue
  )}`;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Check out ${event.title} on EventEase: ${window.location.href}`
  )}`;

  const faqsList =
    event.faqs && event.faqs.length > 0
      ? event.faqs
      : [
          {
            q: "What is the cancellation and refund policy?",
            a: "Tickets can be cancelled from My Bookings before the event starts.",
          },
          {
            q: "What should I carry to the venue?",
            a: "Carry your QR ticket pass from My Bookings and a valid photo ID.",
          },
        ];

  return (
    <div>
      {liveToast && (
        <div className="inline-live-toast card" role="status">
          <span>{liveToast}</span>
          <button
            type="button"
            onClick={() => setLiveToast("")}
            aria-label="Dismiss notification"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Wide Event Banner */}
      <section className="details-banner-wrap">
        <img
          src={bannerImage}
          alt={event.title}
          className="details-banner-img"
        />
        <div className="details-banner-overlay" />

        <div className="details-banner-inner container">
          <div className="details-banner-top-row">
            <Link to="/events" className="details-back-link">
              <ArrowLeft size={16} aria-hidden="true" /> Back to explore
            </Link>

            <div className="banner-action-icons">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="banner-icon-btn"
                aria-label="Copy event link"
                title="Copy link"
              >
                {copiedLink ? <Check size={17} /> : <Link2 size={17} />}
              </button>
              <a
                href={whatsappShareUrl}
                target="_blank"
                rel="noreferrer"
                className="banner-icon-btn"
                aria-label="Share on WhatsApp"
                title="Share on WhatsApp"
              >
                <Share2 size={17} />
              </a>
              <button
                type="button"
                onClick={handleToggleSave}
                className={`banner-icon-btn ${isSaved ? "saved" : ""}`}
                aria-label={isSaved ? "Remove from saved events" : "Save event"}
                aria-pressed={isSaved}
                title={isSaved ? "Saved" : "Save event"}
              >
                <Heart size={17} fill={isSaved ? "currentColor" : "none"} />
              </button>
            </div>
          </div>

          <div className="details-banner-cat-row">
            <span className="details-category-pill">{event.category}</span>
          </div>

          <h1>{event.title}</h1>
          <div className="details-banner-meta">
            <span>
              <Calendar size={16} aria-hidden="true" />{" "}
              {formatEventDate(event.date)}
            </span>
            <span>
              <MapPin size={16} aria-hidden="true" /> {event.venue}
            </span>
            <span>
              <User size={16} aria-hidden="true" /> Hosted by{" "}
              {event.organizer?.name || "EventEase Organizer"}
            </span>
          </div>
        </div>
      </section>

      <div className="container">
        <div className="details-layout">
          {/* Left Content Column */}
          <div className="details-left-col">
            {/* Key Event Info Tiles (Duration, Language, Age limit, Total capacity) */}
            <div className="details-info-4grid">
              <div className="card highlight-box">
                <span className="highlight-label">Duration</span>
                <strong>{event.duration || "3 hours"}</strong>
              </div>
              <div className="card highlight-box">
                <span className="highlight-label">Language</span>
                <strong>{event.language || "English / Hindi"}</strong>
              </div>
              <div className="card highlight-box">
                <span className="highlight-label">Age limit</span>
                <strong>{event.ageLimit || "All ages"}</strong>
              </div>
              <div className="card highlight-box">
                <span className="highlight-label">Total capacity</span>
                <strong>{event.totalTickets} seats</strong>
              </div>
            </div>

            <div className="card details-main-card">
              <div className="details-tabs" role="tablist" aria-label="Event details sections">
                {[
                  { id: "about", label: "About" },
                  { id: "schedule", label: "Schedule" },
                  { id: "venue", label: "Venue" },
                  { id: "reviews", label: `Reviews (${reviews.length})` },
                  { id: "faqs", label: "FAQs" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`details-tab-btn ${
                      activeTab === tab.id ? "active" : ""
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* TAB: ABOUT */}
              {activeTab === "about" && (
                <div className="details-tab-panel" role="tabpanel">
                  {event.highlights && event.highlights.length > 0 && (
                    <div className="details-subblock">
                      <h2>Event highlights</h2>
                      <ul className="highlights-checklist">
                        {event.highlights.map((item, idx) => (
                          <li key={idx}>
                            <CheckCircle2 size={17} aria-hidden="true" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="details-subblock">
                    <h2>About this event</h2>
                    <p className="details-description-text">
                      {event.description}
                    </p>
                  </div>

                  {event.artists && event.artists.length > 0 && (
                    <div className="details-subblock">
                      <h2>Artists &amp; speakers</h2>
                      <div className="artists-row">
                        {event.artists.map((artist, idx) => (
                          <div key={idx} className="artist-chip-card">
                            {artist.image ? (
                              <img
                                src={artist.image}
                                alt={artist.name}
                                className="artist-avatar-img"
                              />
                            ) : (
                              <span className="artist-avatar-fallback">
                                {artist.name?.charAt(0).toUpperCase() || "A"}
                              </span>
                            )}
                            <div>
                              <strong>{artist.name}</strong>
                              <span>{artist.role}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {event.organizer && (
                    <div className="details-subblock">
                      <h2>Organizer</h2>
                      <div className="organizer-profile-card">
                        <div className="organizer-profile-left">
                          <span className="organizer-avatar-circle">
                            {event.organizer.name?.charAt(0).toUpperCase() || "O"}
                          </span>
                          <div>
                            <strong>{event.organizer.name}</strong>
                            <p className="muted-text">
                              {organizerEventCount} event
                              {organizerEventCount === 1 ? "" : "s"} hosted on
                              EventEase
                            </p>
                          </div>
                        </div>
                        <Link
                          to={`/events?organizer=${event.organizer._id}`}
                          className="btn btn-secondary btn-sm"
                        >
                          More events by this organizer
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB: SCHEDULE */}
              {activeTab === "schedule" && (
                <div className="details-tab-panel" role="tabpanel">
                  <h2>Event schedule</h2>
                  {event.schedule && event.schedule.length > 0 ? (
                    <ol className="schedule-timeline">
                      {event.schedule.map((slot, idx) => (
                        <li key={idx} className="timeline-item">
                          <span className="timeline-dot" aria-hidden="true" />
                          <div className="timeline-content">
                            <span className="timeline-time">{slot.time}</span>
                            <strong>{slot.label}</strong>
                          </div>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <EmptyState
                      title="Schedule coming soon"
                      description="The organizer hasn't published a detailed timeline yet."
                      icon={Clock}
                    />
                  )}
                </div>
              )}

              {/* TAB: VENUE */}
              {activeTab === "venue" && (
                <div className="details-tab-panel" role="tabpanel">
                  <h2>Venue &amp; directions</h2>
                  <div className="venue-card-box">
                    <div className="venue-address-block">
                      <strong>{event.venue}</strong>
                      <p className="muted-text">
                        Gates open 45 minutes prior to start time. Bring your QR
                        pass for smooth check-in.
                      </p>
                    </div>

                    <div className="venue-action-row">
                      <a
                        href={directionsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        <Navigation size={15} aria-hidden="true" /> Get
                        directions
                      </a>
                      <a
                        href={buildGoogleCalendarUrl(event)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        <CalendarPlus size={15} aria-hidden="true" /> Add to
                        calendar
                      </a>
                    </div>

                    <div className="venue-map-wrap">
                      <iframe
                        title={`Map for ${event.venue}`}
                        src={mapEmbedUrl}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: REVIEWS */}
              {activeTab === "reviews" && (
                <div className="details-tab-panel" role="tabpanel">
                  <div className="reviews-summary-head">
                    <div>
                      <h2>Attendee reviews</h2>
                      <p className="muted-text">
                        Verified feedback from confirmed ticket holders
                      </p>
                    </div>
                    <div className="rating-pill-box">
                      <Star size={18} fill="currentColor" aria-hidden="true" />
                      <strong>
                        {reviews.length > 0 ? averageRating.toFixed(1) : "—"}
                      </strong>
                      <span>({reviews.length})</span>
                    </div>
                  </div>

                  {reviewsLoading ? (
                    <SkeletonCard count={1} />
                  ) : reviews.length === 0 ? (
                    <EmptyState
                      title="No reviews yet"
                      description={
                        isPastEvent
                          ? "Attendees with confirmed bookings can leave the first review below."
                          : "Reviews open after this event takes place."
                      }
                      icon={Star}
                    />
                  ) : (
                    <div className="reviews-list">
                      {reviews.map((rev) => (
                        <div key={rev._id} className="review-item-card">
                          <div className="review-item-top">
                            <strong>{rev.user?.name || "Attendee"}</strong>
                            <span className="review-stars">
                              {"★".repeat(rev.rating)}
                              {"☆".repeat(5 - rev.rating)}
                            </span>
                          </div>
                          <p>{rev.comment}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="review-form-box">
                    <h3>Write a review</h3>
                    {!isAuthenticated ? (
                      <p className="muted-text">
                        <Link to="/login">Log in</Link> with an account that
                        attended this event to submit a review.
                      </p>
                    ) : !isPastEvent ? (
                      <p className="muted-text">
                        Reviews can only be submitted after the event ends by
                        attendees with a confirmed booking.
                      </p>
                    ) : (
                      <form
                        onSubmit={handleSubmitReview}
                        className="stack-form"
                      >
                        {reviewError && (
                          <div className="alert alert-error">{reviewError}</div>
                        )}
                        {reviewSuccess && (
                          <div className="alert alert-success">
                            {reviewSuccess}
                          </div>
                        )}

                        <div className="form-field">
                          <label htmlFor="review-rating">Rating</label>
                          <select
                            id="review-rating"
                            value={reviewRating}
                            onChange={(e) => setReviewRating(e.target.value)}
                          >
                            <option value="5">5 — Excellent</option>
                            <option value="4">4 — Great</option>
                            <option value="3">3 — Good</option>
                            <option value="2">2 — Fair</option>
                            <option value="1">1 — Poor</option>
                          </select>
                        </div>

                        <div className="form-field">
                          <label htmlFor="review-comment">Your review</label>
                          <textarea
                            id="review-comment"
                            rows="3"
                            placeholder="Share your experience..."
                            value={reviewComment}
                            onChange={(e) => setReviewComment(e.target.value)}
                            required
                          />
                        </div>

                        <button
                          type="submit"
                          className="btn btn-primary btn-sm"
                          disabled={reviewSubmitting}
                        >
                          {reviewSubmitting ? "Submitting..." : "Submit review"}
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              )}

              {/* TAB: FAQS */}
              {activeTab === "faqs" && (
                <div className="details-tab-panel" role="tabpanel">
                  <h2>FAQs &amp; policies</h2>
                  <div className="faq-accordion">
                    {faqsList.map((faq, idx) => {
                      const isOpen = openFaqIndex === idx;
                      return (
                        <div key={idx} className="faq-item">
                          <button
                            type="button"
                            className="faq-trigger"
                            aria-expanded={isOpen}
                            onClick={() =>
                              setOpenFaqIndex(isOpen ? -1 : idx)
                            }
                          >
                            <span>{faq.q}</span>
                            <ChevronDown
                              size={17}
                              className={isOpen ? "faq-chevron open" : "faq-chevron"}
                              aria-hidden="true"
                            />
                          </button>
                          {isOpen && <p className="faq-answer">{faq.a}</p>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Sticky Right-Side Booking Card */}
          <aside className="card booking-sticky-card">
            <div className="booking-top-chips">
              <span className="countdown-chip">
                <Clock size={13} aria-hidden="true" /> {countdownText}
              </span>
              {isSellingFast && (
                <span className="selling-fast-chip">Selling fast</span>
              )}
            </div>

            <div className="booking-card-header">
              <span className="muted-text">Ticket price</span>
              <strong className="booking-card-price">
                {event.price === 0 ? "Free" : `Rs. ${event.price}`}
              </strong>
            </div>

            <div className="tickets-left-block">
              <div className="tickets-left-row">
                <span className={`tickets-status-${progressTone}`}>
                  {isSoldOut
                    ? "Sold out"
                    : `${event.availableTickets} tickets left`}
                </span>
                <span className="muted-text">of {event.totalTickets}</span>
              </div>
              <div className="progress-track">
                <div
                  className={`progress-fill ${progressTone}`}
                  style={{
                    width: `${isSoldOut ? 100 : Math.max(percentLeft, 6)}%`,
                  }}
                />
              </div>
            </div>

            <div className="live-viewers-row">
              <Eye size={14} aria-hidden="true" />
              <span>
                {viewerCount} {viewerCount === 1 ? "person" : "people"} viewing
                now
              </span>
            </div>

            {error && <div className="alert alert-error">{error}</div>}
            {message && <div className="alert alert-success">{message}</div>}

            {isSoldOut ? (
              <div className="waitlist-panel">
                <p className="muted-text">
                  All tickets are currently booked. Join the waitlist and
                  we&apos;ll notify you immediately if seats reopen.
                </p>
                <p className="waitlist-queue-text">
                  Currently on waitlist:{" "}
                  <strong>{event.waitlist?.length || 0}</strong>
                </p>
                <button
                  type="button"
                  onClick={handleWaitlistToggle}
                  className={`btn btn-full ${
                    isOnWaitlist ? "btn-secondary" : "btn-primary"
                  }`}
                  disabled={actionLoading}
                >
                  {actionLoading
                    ? "Please wait..."
                    : isOnWaitlist
                    ? "Leave waitlist"
                    : "Join waitlist"}
                </button>
              </div>
            ) : (
              <form onSubmit={handleBookTickets} className="booking-form">
                <div className="form-field">
                  <label htmlFor="quantity">Number of tickets</label>
                  <div className="qty-stepper-row">
                    <button
                      type="button"
                      className="qty-step-btn"
                      onClick={() => {
                        setQuantity((q) => Math.max(1, Number(q) - 1));
                        setAppliedCoupon(null);
                      }}
                      aria-label="Decrease ticket quantity"
                    >
                      <Minus size={16} />
                    </button>
                    <input
                      id="quantity"
                      type="number"
                      min={1}
                      max={maxBookable}
                      value={safeQuantity}
                      onChange={(e) => {
                        const val = Math.min(
                          maxBookable,
                          Math.max(1, Number(e.target.value) || 1)
                        );
                        setQuantity(val);
                        setAppliedCoupon(null);
                      }}
                      required
                    />
                    <button
                      type="button"
                      className="qty-step-btn"
                      onClick={() => {
                        setQuantity((q) =>
                          Math.min(maxBookable, Number(q) + 1)
                        );
                        setAppliedCoupon(null);
                      }}
                      aria-label="Increase ticket quantity"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <span className="helper-text">Max 6 tickets per booking</span>
                </div>

                {/* Coupon Input */}
                {event.price > 0 && (
                  <div className="coupon-block">
                    <label htmlFor="coupon-code" className="coupon-label">
                      <Tag size={13} aria-hidden="true" /> Have a coupon?
                    </label>
                    <div className="coupon-input-row">
                      <input
                        id="coupon-code"
                        type="text"
                        placeholder="Try EASE10 or WELCOME50"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                      />
                      {appliedCoupon ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedCoupon(null);
                            setCouponInput("");
                            setCouponError("");
                          }}
                          className="btn btn-secondary btn-sm"
                        >
                          Remove
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleApplyCoupon}
                          disabled={couponLoading}
                          className="btn btn-secondary btn-sm"
                        >
                          {couponLoading ? "..." : "Apply"}
                        </button>
                      )}
                    </div>
                    {couponError && (
                      <span className="field-error">{couponError}</span>
                    )}
                    {appliedCoupon && (
                      <span className="coupon-applied-msg">
                        {appliedCoupon.message}
                      </span>
                    )}
                  </div>
                )}

                {/* Order Summary */}
                <div className="order-summary-box">
                  <div className="summary-line">
                    <span>
                      {safeQuantity} x{" "}
                      {event.price === 0 ? "Free" : `Rs. ${event.price}`}
                    </span>
                    <span>
                      {subtotal === 0 ? "Free" : `Rs. ${subtotal}`}
                    </span>
                  </div>
                  <div className="summary-line">
                    <span>Platform fee (5%)</span>
                    <span>
                      {platformFee === 0 ? "Rs. 0" : `Rs. ${platformFee}`}
                    </span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="summary-line discount">
                      <span>Coupon ({appliedCoupon.code})</span>
                      <span>− Rs. {discountAmount}</span>
                    </div>
                  )}
                  <div className="summary-line total">
                    <strong>Total</strong>
                    <strong>
                      {finalTotal === 0 ? "Free" : `Rs. ${finalTotal}`}
                    </strong>
                  </div>
                </div>

                {isAuthenticated ? (
                  <button
                    type="submit"
                    className="btn btn-primary btn-full"
                    disabled={actionLoading}
                  >
                    {actionLoading ? "Booking tickets..." : "Book tickets"}
                  </button>
                ) : (
                  <Link to="/login" className="btn btn-primary btn-full">
                    Log in to book tickets
                  </Link>
                )}

                <ul className="booking-trust-list">
                  <li>
                    <ShieldCheck size={14} aria-hidden="true" /> Instant email
                    confirmation
                  </li>
                  <li>
                    <QrCode size={14} aria-hidden="true" /> QR pass saved in My
                    Bookings
                  </li>
                  <li>
                    <RotateCcw size={14} aria-hidden="true" /> Easy cancellation
                    before event starts
                  </li>
                </ul>
              </form>
            )}
          </aside>
        </div>

        {/* You May Also Like */}
        <section className="similar-events-section">
          <div className="section-head">
            <div>
              <h2>You may also like</h2>
              <p className="muted-text">
                More {event.category.toLowerCase()} events happening soon
              </p>
            </div>
            <Link
              to={`/events?category=${encodeURIComponent(event.category)}`}
              className="section-view-all"
            >
              View all {event.category}
            </Link>
          </div>

          {similarLoading ? (
            <SkeletonCard count={4} />
          ) : similarEvents.length === 0 ? (
            <EmptyState
              title="No similar events yet"
              description="Explore all categories to discover more events."
              action={
                <Link to="/events" className="btn btn-secondary btn-sm">
                  Explore events
                </Link>
              }
            />
          ) : (
            <div className="events-grid">
              {similarEvents.map((sim) => (
                <EventCard key={sim._id} event={sim} />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Booking Success Confirmation Modal */}
      {confirmationModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
        >
          <div className="card modal-card modal-card-wide">
            <button
              type="button"
              className="modal-close-float"
              onClick={() => setConfirmationModal(null)}
              aria-label="Close confirmation modal"
            >
              <X size={18} />
            </button>

            <div className="confirm-modal-center">
              <div className="confirm-check-circle" aria-hidden="true">
                <CheckCircle2 size={32} />
              </div>
              <h2 id="booking-modal-title">Booking confirmed!</h2>
              <p className="muted-text">
                Confirmation sent to your email (
                {confirmationModal.booking.user?.email}).
              </p>

              <div className="confirm-id-box">
                <span>Booking ID &amp; Ticket Code</span>
                <strong>{confirmationModal.booking.ticketCode}</strong>
                <small className="muted-text">
                  ID: {confirmationModal.booking._id}
                </small>
              </div>

              {confirmationModal.emailPreviewUrl && (
                <a
                  href={confirmationModal.emailPreviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="email-preview-link"
                >
                  Open Nodemailer email preview <ExternalLink size={14} />
                </a>
              )}

              <div className="confirm-modal-actions">
                <Link
                  to={`/booking-confirmation/${confirmationModal.booking._id}`}
                  state={confirmationModal}
                  className="btn btn-primary"
                >
                  View QR pass
                </Link>
                <Link to="/my-bookings" className="btn btn-secondary">
                  Your bookings
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
