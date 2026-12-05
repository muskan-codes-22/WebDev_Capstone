import api from "./api";

export const EVENT_CATEGORIES = [
  "All",
  "Music",
  "Technology",
  "Sports",
  "Workshop",
  "Arts",
  "Business",
  "Other",
];

export const formatEventDate = (dateValue) => {
  if (!dateValue) return "";
  return new Date(dateValue).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

export const fetchEvents = async (params = {}) => {
  const response = await api.get("/events", { params });
  return response.data;
};

export const fetchEventById = async (eventId) => {
  const response = await api.get(`/events/${eventId}`);
  return response.data;
};

export const joinEventWaitlist = async (eventId) => {
  const response = await api.post(`/events/${eventId}/waitlist`);
  return response.data;
};

export const leaveEventWaitlist = async (eventId) => {
  const response = await api.delete(`/events/${eventId}/waitlist`);
  return response.data;
};

export const fetchOrganizerEvents = async () => {
  const response = await api.get("/events/organizer/my");
  return response.data;
};

export const createNewEvent = async (eventData) => {
  const response = await api.post("/events", eventData);
  return response.data;
};

export const updateExistingEvent = async (eventId, eventData) => {
  const response = await api.put(`/events/${eventId}`, eventData);
  return response.data;
};

export const deleteExistingEvent = async (eventId) => {
  const response = await api.delete(`/events/${eventId}`);
  return response.data;
};

export const fetchSimilarEvents = async (eventId) => {
  const response = await api.get(`/events/${eventId}/similar`);
  return response.data;
};

export const fetchEventReviews = async (eventId) => {
  const response = await api.get(`/events/${eventId}/reviews`);
  return response.data;
};

export const submitEventReview = async (eventId, reviewData) => {
  const response = await api.post(`/events/${eventId}/reviews`, reviewData);
  return response.data;
};

export const fetchWishlist = async () => {
  const response = await api.get("/wishlist");
  return response.data;
};

export const toggleWishlistEvent = async (eventId) => {
  const response = await api.post(`/wishlist/${eventId}`);
  return response.data;
};
