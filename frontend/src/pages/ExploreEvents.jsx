import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal } from "lucide-react";
import EmptyState from "../components/EmptyState";
import EventCard from "../components/EventCard";
import SkeletonCard from "../components/SkeletonCard";
import { useSocket } from "../context/SocketContext";
import { EVENT_CATEGORIES, fetchEvents } from "../services/eventService";

const SIDEBAR_CATEGORIES = EVENT_CATEGORIES.filter((c) => c !== "All");
const PAGE_SIZE = 8;

export default function ExploreEvents() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get("category") || "";
  const initialSearch = searchParams.get("search") || "";
  const organizerFilter = searchParams.get("organizer") || "";

  const [allEvents, setAllEvents] = useState([]);
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [selectedCategories, setSelectedCategories] = useState(() =>
    initialCategory && initialCategory !== "All" ? [initialCategory] : []
  );
  const [priceFilter, setPriceFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [sortBy, setSortBy] = useState("soonest");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const socketContext = useSocket();
  const socket = socketContext?.socket;

  // Load events once so typing filters instantly with 0ms lag
  useEffect(() => {
    const loadEvents = async () => {
      try {
        setLoading(true);
        setError("");
        const data = await fetchEvents();
        setAllEvents(data.events || []);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load events.");
      } finally {
        setLoading(false);
      }
    };

    loadEvents();
  }, []);

  // Sync URL query params (from Navbar or Home category links) into filter state
  useEffect(() => {
    const urlSearch = searchParams.get("search") || "";
    const urlCat = searchParams.get("category") || "";
    setSearchInput(urlSearch);
    if (urlCat && urlCat !== "All") {
      setSelectedCategories([urlCat]);
    }
  }, [searchParams]);

  // Real-time seat count updates via Socket.IO
  useEffect(() => {
    if (!socket) return undefined;

    const handleAvailabilityUpdate = ({ eventId, availableTickets }) => {
      setAllEvents((prev) =>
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

  const toggleCategory = (cat) => {
    setVisibleCount(PAGE_SIZE);
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  };

  const handleSearchChange = (value) => {
    setSearchInput(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setVisibleCount(PAGE_SIZE);
    const nextParams = {};
    if (searchInput.trim()) nextParams.search = searchInput.trim();
    setSearchParams(nextParams);
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setSelectedCategories([]);
    setPriceFilter("all");
    setDateFilter("all");
    setSortBy("soonest");
    setVisibleCount(PAGE_SIZE);
    setSearchParams({});
  };

  const filteredAndSorted = useMemo(() => {
    const now = new Date();
    const weekLimit = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const monthLimit = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const query = searchInput.trim().toLowerCase();

    const filtered = allEvents.filter((ev) => {
      if (
        organizerFilter &&
        ev.organizer?._id !== organizerFilter &&
        ev.organizer !== organizerFilter
      ) {
        return false;
      }

      if (query) {
        const matchesQuery =
          ev.title?.toLowerCase().includes(query) ||
          ev.venue?.toLowerCase().includes(query) ||
          ev.category?.toLowerCase().includes(query) ||
          ev.description?.toLowerCase().includes(query);
        if (!matchesQuery) return false;
      }

      if (
        selectedCategories.length > 0 &&
        !selectedCategories.includes(ev.category)
      ) {
        return false;
      }

      if (priceFilter === "free" && ev.price !== 0) return false;
      if (priceFilter === "under300" && (ev.price === 0 || ev.price >= 300)) {
        return false;
      }
      if (priceFilter === "300to500" && (ev.price < 300 || ev.price > 500)) {
        return false;
      }
      if (priceFilter === "above500" && ev.price <= 500) return false;

      const evDate = new Date(ev.date);
      if (dateFilter === "week" && (evDate < now || evDate > weekLimit)) {
        return false;
      }
      if (dateFilter === "month" && (evDate < now || evDate > monthLimit)) {
        return false;
      }

      return true;
    });

    const sorted = [...filtered];
    if (sortBy === "priceAsc") {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === "priceDesc") {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === "seats") {
      sorted.sort((a, b) => b.availableTickets - a.availableTickets);
    } else {
      sorted.sort((a, b) => new Date(a.date) - new Date(b.date));
    }

    return sorted;
  }, [
    allEvents,
    searchInput,
    selectedCategories,
    priceFilter,
    dateFilter,
    sortBy,
    organizerFilter,
  ]);

  const visibleEvents = filteredAndSorted.slice(0, visibleCount);
  const hasMore = visibleCount < filteredAndSorted.length;

  return (
    <div className="container">
      <div className="explore-page-head">
        <h1>Explore events</h1>
        <p className="muted-text">
          Discover upcoming concerts, workshops, tech summits, and live sports.
        </p>
      </div>

      <div className="explore-layout">
        {/* Left Filter Sidebar */}
        <aside className="card filter-sidebar" aria-label="Event filters">
          <div className="filter-sidebar-head">
            <span className="filter-title">
              <SlidersHorizontal size={16} aria-hidden="true" /> Filters
            </span>
            <button
              type="button"
              onClick={handleClearFilters}
              className="btn-link-clear"
            >
              Clear all
            </button>
          </div>

          <div className="filter-section">
            <h3>Category</h3>
            <div className="checkbox-list">
              {SIDEBAR_CATEGORIES.map((cat) => (
                <label key={cat} className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={selectedCategories.includes(cat)}
                    onChange={() => toggleCategory(cat)}
                  />
                  <span>{cat}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="filter-section">
            <h3>Price range</h3>
            <div className="radio-list">
              {[
                { id: "all", label: "All prices" },
                { id: "free", label: "Free" },
                { id: "under300", label: "Under Rs. 300" },
                { id: "300to500", label: "Rs. 300 – Rs. 500" },
                { id: "above500", label: "Over Rs. 500" },
              ].map((opt) => (
                <label key={opt.id} className="checkbox-row">
                  <input
                    type="radio"
                    name="priceFilter"
                    checked={priceFilter === opt.id}
                    onChange={() => {
                      setPriceFilter(opt.id);
                      setVisibleCount(PAGE_SIZE);
                    }}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="filter-section">
            <h3>Date</h3>
            <div className="radio-list">
              {[
                { id: "all", label: "Any date" },
                { id: "week", label: "Next 7 days" },
                { id: "month", label: "Next 30 days" },
              ].map((opt) => (
                <label key={opt.id} className="checkbox-row">
                  <input
                    type="radio"
                    name="dateFilter"
                    checked={dateFilter === opt.id}
                    onChange={() => {
                      setDateFilter(opt.id);
                      setVisibleCount(PAGE_SIZE);
                    }}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Results Column */}
        <div className="explore-results-col">
          <div className="explore-toolbar">
            <form onSubmit={handleSearchSubmit} className="explore-search-form">
              <Search size={16} className="navbar-search-icon" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search events, venues or cities"
                placeholder="Type a city, venue or event name (e.g. Delhi)..."
                value={searchInput}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Search
              </button>
            </form>

            <div className="explore-sort-row">
              <span className="results-count">
                {loading
                  ? "Loading..."
                  : `${filteredAndSorted.length} event${
                      filteredAndSorted.length === 1 ? "" : "s"
                    } found`}
              </span>

              <select
                aria-label="Sort events"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="sort-select"
              >
                <option value="soonest">Sort: Soonest first</option>
                <option value="priceAsc">Price: Low to high</option>
                <option value="priceDesc">Price: High to low</option>
                <option value="seats">Most tickets left</option>
              </select>
            </div>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {loading ? (
            <SkeletonCard count={4} />
          ) : visibleEvents.length === 0 ? (
            <EmptyState
              title="No matching events"
              description="Try clearing some filters or searching for another venue or category."
              action={
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="btn btn-primary btn-sm"
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <>
              <div className="explore-grid">
                {visibleEvents.map((event) => (
                  <EventCard key={event._id} event={event} />
                ))}
              </div>

              {hasMore && (
                <div className="load-more-wrap">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="btn btn-secondary"
                  >
                    Load more events
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
