import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getCategoryTheme } from "../assets/eventBanners";
import DashboardLayout from "../components/DashboardLayout";
import {
  createNewEvent,
  EVENT_CATEGORIES,
} from "../services/eventService";

export default function CreateEvent() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "Technology",
    date: "",
    venue: "",
    price: "0",
    totalTickets: "50",
    imageUrl: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (!formData.title.trim()) nextErrors.title = "Please enter an event title.";
    if (!formData.description.trim()) {
      nextErrors.description = "Please add a short event description.";
    }
    if (!formData.date) nextErrors.date = "Please choose a date and time.";
    if (!formData.venue.trim()) nextErrors.venue = "Please enter a venue.";

    const numericPrice = Number(formData.price);
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      nextErrors.price = "Price cannot be negative.";
    }

    const numericTickets = Number(formData.totalTickets);
    if (!Number.isInteger(numericTickets) || numericTickets < 1) {
      nextErrors.totalTickets = "Total tickets must be at least 1.";
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!validate()) return;

    try {
      setSubmitting(true);
      await createNewEvent({
        ...formData,
        price: Number(formData.price),
        totalTickets: Number(formData.totalTickets),
      });
      navigate("/organizer/manage-events");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to create event. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const previewImage =
    formData.imageUrl.trim() ||
    getCategoryTheme(formData.category).defaultImage;

  return (
    <DashboardLayout
      role="organizer"
      title="Create event"
      subtitle="Publish a new event and set ticket pricing and seat capacity."
      actions={
        <Link to="/organizer/manage-events" className="btn btn-secondary btn-sm">
          Back to manage events
        </Link>
      }
    >
      <div className="card form-panel-card">
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="stack-form" noValidate>
          <div className="form-field">
            <label htmlFor="title">Event title</label>
            <input
              id="title"
              name="title"
              type="text"
              placeholder="e.g., Full Stack Bootcamp 2026"
              value={formData.title}
              onChange={handleChange}
            />
            {fieldErrors.title && (
              <span className="field-error">{fieldErrors.title}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              rows="4"
              placeholder="Tell attendees what to expect..."
              value={formData.description}
              onChange={handleChange}
            />
            {fieldErrors.description && (
              <span className="field-error">{fieldErrors.description}</span>
            )}
          </div>

          <div className="form-grid-2">
            <div className="form-field">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
              >
                {EVENT_CATEGORIES.filter((c) => c !== "All").map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="date">Date &amp; time</label>
              <input
                id="date"
                name="date"
                type="datetime-local"
                value={formData.date}
                onChange={handleChange}
              />
              {fieldErrors.date && (
                <span className="field-error">{fieldErrors.date}</span>
              )}
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="venue">Venue</label>
            <input
              id="venue"
              name="venue"
              type="text"
              placeholder="e.g., Main Auditorium, Block A"
              value={formData.venue}
              onChange={handleChange}
            />
            {fieldErrors.venue && (
              <span className="field-error">{fieldErrors.venue}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="imageUrl">Cover image URL (optional)</label>
            <input
              id="imageUrl"
              name="imageUrl"
              type="url"
              placeholder="https://example.com/banner.jpg (leave blank for default category photo)"
              value={formData.imageUrl}
              onChange={handleChange}
            />
            <div className="image-preview-box">
              <img
                src={previewImage}
                alt="Event cover preview"
                onError={(e) => {
                  e.currentTarget.src = getCategoryTheme(
                    formData.category
                  ).defaultImage;
                }}
              />
              <span className="muted-text">Cover image preview</span>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-field">
              <label htmlFor="price">Ticket price (Rs.)</label>
              <input
                id="price"
                name="price"
                type="number"
                min="0"
                value={formData.price}
                onChange={handleChange}
              />
              {fieldErrors.price && (
                <span className="field-error">{fieldErrors.price}</span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="totalTickets">Total tickets</label>
              <input
                id="totalTickets"
                name="totalTickets"
                type="number"
                min="1"
                value={formData.totalTickets}
                onChange={handleChange}
              />
              {fieldErrors.totalTickets && (
                <span className="field-error">{fieldErrors.totalTickets}</span>
              )}
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? "Publishing..." : "Publish event"}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
