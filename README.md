# EventEase — Event Management & Ticket Booking System

EventEase is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) event discovery and ticket booking web application. Users can search events, view live seat counts and concurrent viewer activity, book up to 6 tickets per order with promo coupons and QR e-ticket passes, save wishlisted events, and review past attended events—while organizers manage events and attendees with real-time Recharts analytics and admins oversee users and platform moderation.

---

## Live Deployment Links
- **Frontend (Planned / Pending Deployment):** Vercel (`frontend/vercel.json` configured for React SPA routing) — *Not yet deployed live; runs locally at `http://localhost:5173`*
- **Backend + Socket.IO (Planned / Pending Deployment):** Persistent Node host required (e.g., Render / Railway — **not** serverless) — *Runs locally at `http://localhost:5000`*
- **Database:** MongoDB local (`mongodb://localhost:27017/eventease`) / MongoDB Atlas

---

## Features

### User Features
- Register and log in with Email/Password (`bcrypt` + JWT) or **GitHub OAuth**
- Browse featured carousel and explore events with instant search, category, price range, date filter, and sorting
- Enhanced Event Details with schedule timeline, Google Maps embed + Google Calendar export, FAQ accordion, Share/Wishlist toggle, similar events, and **live seat count + live viewers indicator** via Socket.IO
- Book up to 6 tickets per transaction with **atomic MongoDB availability check** (prevents overselling), **promo coupons** (`EASE10`, `WELCOME50`, `CAMPUS20`), and server-computed 5% platform fee
- **Unique Ticket Code (`EVT-XXXXXXXX`) + scannable QR Pass** (`qrcode.react`) in Booking Confirmation and My Bookings
- **Booking Confirmation Email** via Nodemailer (SMTP or automatic Ethereal preview fallback)
- Cancel upcoming bookings anytime before the event starts (atomically restores seats)
- **Sold-Out Event Waitlist** with instant Socket.IO notifications when seats reopen
- Post **verified attendee reviews** (1–5 stars) for past events with a confirmed booking

### Organizer Features
- Create, edit, and delete their own events with capacity/price validation
- Monitor live seat availability, waitlist counts, and Recharts sales/revenue analytics
- View attendee lists, confirmed tickets sold, ticket codes, and per-event revenue (auto-refreshing in real time)

### Admin Features
- Platform-wide overview dashboard with Recharts category and ticket-sales charts
- Manage users (inspect sign-in method, change roles, remove accounts)
- Moderate and delete any event across the platform

---

## Technology Stack

- **Frontend:** React 19 (Vite 8), React Router DOM 7, Axios, Socket.IO Client, Framer Motion, Recharts, Lucide React, `qrcode.react`
- **Backend:** Node.js, Express 5 (MVC Architecture), Socket.IO 4, Node.js `EventEmitter` (`eventBus`), Nodemailer 10, Helmet, Express Rate Limit
- **Database:** MongoDB + Mongoose 9
- **Authentication & Security:** JWT (`jsonwebtoken`), `bcrypt`, GitHub OAuth 2.0, Role-Based Access Control (`user` / `organizer` / `admin`)

---

## Project Folder Structure

```text
WebDev_Capstone/
├── backend/
│   ├── config/
│   │   └── db.js                   # MongoDB connection
│   ├── controllers/                # Route business logic (auth, event, booking, review, wishlist, admin)
│   ├── middleware/
│   │   └── authMiddleware.js       # JWT protect() and authorizeRoles()
│   ├── models/                     # Mongoose schemas (User, Event, Booking, Review)
│   ├── routes/                     # REST endpoints (auth, events, bookings, wishlist, admin)
│   ├── sockets/
│   │   └── socketHandler.js        # Socket.IO server & EventEmitter bridges
│   ├── utils/                      # eventEmitter, generateToken, generateTicketCode, sendEmail, seedData
│   ├── .env.example
│   └── server.js                   # Express + HTTP + Socket.IO entrypoint, Helmet, rate limit, global error handler
├── frontend/
│   ├── public/events/              # Local event cover images
│   ├── vercel.json                 # Vercel SPA rewrite configuration
│   ├── .env.example
│   └── src/
│       ├── components/             # Navbar, EventCard, ProtectedRoute, NotificationBanner, AnalyticsCharts, etc.
│       ├── context/                # AuthContext, SocketContext
│       ├── pages/                  # Public, User, Organizer, and Admin pages
│       └── services/               # Axios client & API modules
├── docs/
│   ├── EventEase.postman_collection.json
│   └── AUDIT_REPORT.md
├── API_DOCS.md
└── README.md
```

---

## Local Setup Instructions

### Prerequisites
- Node.js (v18+ recommended; tested on v22.21.0)
- MongoDB running locally (`mongodb://localhost:27017/`) or a MongoDB Atlas URI

### 1. Backend Setup
```bash
cd backend
npm install
```
Create `backend/.env` from `backend/.env.example`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/eventease
CLIENT_URL=http://localhost:5173
JWT_SECRET=your_jwt_secret_here
JWT_EXPIRES_IN=7d
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret
GITHUB_CALLBACK_URL=http://localhost:5000/api/auth/github/callback
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
EMAIL_FROM="EventEase <noreply@eventease.com>"
```
*(When `EMAIL_USER` / `EMAIL_PASS` are left as placeholders, Nodemailer automatically falls back to Ethereal Email and prints an online preview URL in the server terminal and API response.)*

### 2. Seed Sample Data (Demo Accounts & 11 Events)
```bash
cd backend
npm run seed
```
Seeded demo login credentials (**password for all: `password123`**):
- **User:** `user@eventease.dev`
- **Organizer:** `organizer@eventease.dev`
- **Admin:** `admin@eventease.dev`

Start the backend:
```bash
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
npm install
```
Create `frontend/.env` from `frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_BACKEND_URL=http://localhost:5000
```

Start the frontend:
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## API & Audit Documentation
- **REST & Socket.IO Reference:** [API_DOCS.md](./API_DOCS.md)
- **Postman Collection:** [docs/EventEase.postman_collection.json](./docs/EventEase.postman_collection.json)
- **Capstone Audit Report:** [docs/AUDIT_REPORT.md](./docs/AUDIT_REPORT.md)
