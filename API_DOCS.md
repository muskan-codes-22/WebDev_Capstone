# EventEase API Documentation

Base URL (Local): `http://localhost:5000/api`  
Postman Collection: [docs/EventEase.postman_collection.json](./docs/EventEase.postman_collection.json)

Protected routes require the header:
```http
Authorization: Bearer <your_jwt_token>
```

---

## 1. Health Check
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Verify backend server status |

---

## 2. Authentication Routes (`/api/auth`)

| Method | Endpoint | Access | Body / Query | Description |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public (rate-limited) | `{ name, email, password, role }` (`role`: `"user"` or `"organizer"`) | Register account & return JWT |
| `POST` | `/api/auth/login` | Public (rate-limited) | `{ email, password }` | Authenticate & return JWT |
| `GET` | `/api/auth/me` | Private | — | Get currently logged-in user |
| `GET` | `/api/auth/github` | Public | — | Redirect to GitHub OAuth consent |
| `GET` | `/api/auth/github/callback` | Public | `?code=...` | Handle GitHub OAuth & redirect to frontend with JWT |

---

## 3. Event, Waitlist & Review Routes (`/api/events`)

| Method | Endpoint | Access | Body / Query | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | Public | `?search=&category=&organizer=&minPrice=&maxPrice=&dateRange=` | List events with optional search, category, organizer, price, and date filters |
| `GET` | `/api/events/:id` | Public | — | Get single event details + `organizerEventCount` |
| `GET` | `/api/events/:id/similar` | Public | — | Get up to 4 similar events from the same category |
| `GET` | `/api/events/organizer/my` | Organizer / Admin | — | List events created by logged-in organizer |
| `POST` | `/api/events` | Organizer / Admin | `{ title, description, category, date, venue, price, totalTickets, imageUrl? }` | Create a new event |
| `PUT` | `/api/events/:id` | Owner / Admin | Any updatable event fields | Update event & adjust ticket availability |
| `DELETE` | `/api/events/:id` | Owner / Admin | — | Delete event, linked bookings, and reviews |
| `POST` | `/api/events/:id/waitlist` | Private | — | Join waitlist when `availableTickets === 0` |
| `DELETE` | `/api/events/:id/waitlist` | Private | — | Leave waitlist for an event |
| `GET` | `/api/events/:id/reviews` | Public | — | Fetch event reviews and average rating |
| `POST` | `/api/events/:id/reviews` | Private | `{ rating, comment }` (`rating`: integer 1–5) | Post 1 review per user for a past event with a confirmed booking |

---

## 4. Booking & Coupon Routes (`/api/bookings`)

| Method | Endpoint | Access | Body | Description |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/bookings/validate-coupon` | Private | `{ code, subtotal }` | Validate promo coupon (`EASE10`, `WELCOME50`, `CAMPUS20`) |
| `POST` | `/api/bookings` | Private | `{ eventId, quantity, couponCode? }` | Atomically book up to 6 tickets for an upcoming event, generate `ticketCode`, send confirmation email & emit Socket.IO events |
| `GET` | `/api/bookings/my` | Private | — | Get logged-in user's booking history |
| `GET` | `/api/bookings/:id` | Owner / Organizer / Admin | — | Get single booking confirmation details |
| `PATCH` | `/api/bookings/:id/cancel` | Owner / Admin | — | Cancel upcoming booking & restore `availableTickets` |
| `GET` | `/api/bookings/event/:eventId` | Organizer Owner / Admin | — | Get event attendees, tickets sold, and revenue |

---

## 5. Wishlist Routes (`/api/wishlist`)

| Method | Endpoint | Access | Body | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/wishlist` | Private | — | Get saved event IDs for logged-in user |
| `POST` | `/api/wishlist/:eventId` | Private | — | Toggle event saved/unsaved state |

---

## 6. Admin Routes (`/api/admin`)

| Method | Endpoint | Access | Body | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/users` | Admin | — | List all users (passwords excluded) |
| `PATCH` | `/api/admin/users/:id/role` | Admin | `{ role }` (`"user"`, `"organizer"`, `"admin"`) | Change a user's role |
| `DELETE` | `/api/admin/users/:id` | Admin | — | Delete a user and their bookings |
| `GET` | `/api/admin/events` | Admin | — | List all events across all organizers |

---

## 7. Real-Time Socket.IO Events

| Direction | Event Name | Payload | Description |
| :--- | :--- | :--- | :--- |
| Client → Server | `joinUserRoom` | `userId` | Joins `user:<userId>` room for targeted notifications |
| Client → Server | `joinEventRoom` | `eventId` | Joins `event:<eventId>` room & broadcasts live viewer count |
| Client → Server | `leaveEventRoom` | `eventId` | Leaves `event:<eventId>` room & updates viewer count |
| Server → Event Room | `eventViewerCount` | `{ eventId, count }` | Live count of concurrent viewers on Event Details |
| Server → All Clients | `ticketAvailabilityUpdated` | `{ eventId, availableTickets }` | Updates seat counts live after booking or cancellation |
| Server → Target User | `bookingNotification` | `{ id, type, eventId, message }` | Notifies organizers of new bookings & waitlisted users of reopened tickets |
