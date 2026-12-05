import api from "./api";

export const createBooking = async (eventId, quantity, couponCode = "") => {
  const response = await api.post("/bookings", {
    eventId,
    quantity,
    couponCode: couponCode || undefined,
  });
  return response.data;
};

export const validateBookingCoupon = async (code, subtotal) => {
  const response = await api.post("/bookings/validate-coupon", {
    code,
    subtotal,
  });
  return response.data;
};

export const fetchMyBookings = async () => {
  const response = await api.get("/bookings/my");
  return response.data;
};

export const fetchBookingById = async (bookingId) => {
  const response = await api.get(`/bookings/${bookingId}`);
  return response.data;
};

export const cancelBookingById = async (bookingId) => {
  const response = await api.patch(`/bookings/${bookingId}/cancel`);
  return response.data;
};

export const fetchEventAttendees = async (eventId) => {
  const response = await api.get(`/bookings/event/${eventId}`);
  return response.data;
};
