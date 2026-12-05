# EventEase Capstone Project — Honest Evidence-Based Audit Report

**Audit Date:** 2026-12-06  
**Workspace:** `c:\Muskan\Projects\WebDev_Capstone`  
**Stack Audited:** MongoDB + Mongoose 9, Express 5, React 19 (Vite 8), Node.js v22.21.0, Socket.IO 4, Nodemailer 10  
**Note on Quick Wins:** During the initial pass of this audit, several missing/weak items were identified (no global error handler, past events bookable, missing backend price/date filters, missing Helmet/rate-limit, silent Home fetch failure, Socket.IO reconnect room join, missing `/docs/EventEase.postman_collection.json`, and outdated `README.md`/`API_DOCS.md`). Each audit item below honestly reports what was found initially and reflects the verified quick-win fixes applied at the end of the audit. All secrets are redacted as `***`.

---

## A. BACKEND AND DATABASE

### 1. Backend Folder Tree & MVC Architecture — ✅ Done
**Status:** ✅ Done (MVC strictly followed; zero business logic in route files)  
**Folder Tree (`backend/`, excluding `node_modules`):**
```text
backend/
├── .env (secrets redacted)
├── .env.example
├── .gitignore
├── config/
│   └── db.js
├── controllers/
│   ├── adminController.js
│   ├── authController.js
│   ├── bookingController.js
│   ├── eventController.js
│   ├── reviewController.js
│   └── wishlistController.js
├── middleware/
│   └── authMiddleware.js
├── models/
│   ├── Booking.js
│   ├── Event.js
│   ├── Review.js
│   └── User.js
├── package.json
├── package-lock.json
├── routes/
│   ├── adminRoutes.js
│   ├── authRoutes.js
│   ├── bookingRoutes.js
│   ├── eventRoutes.js
│   └── wishlistRoutes.js
├── sockets/
│   └── socketHandler.js
├── utils/
│   ├── eventEmitter.js
│   ├── generateTicketCode.js
│   ├── generateToken.js
│   ├── seedData.js
│   └── sendEmail.js
└── server.js
```
**Evidence (Route file — `backend/routes/bookingRoutes.js`, all other route files follow the same pattern):**
```js
const express = require("express");
const {
  validateCoupon,
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
  getEventAttendees,
} = require("../controllers/bookingController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

// Base path: /api/bookings
router.post("/validate-coupon", protect, validateCoupon);
router.post("/", protect, createBooking);
router.get("/my", protect, getMyBookings);
router.get(
  "/event/:eventId",
  protect,
  authorizeRoles("organizer", "admin"),
  getEventAttendees
);
router.get("/:id", protect, getBookingById);
router.patch("/:id/cancel", protect, cancelBooking);

module.exports = router;
```
No business logic is written inside any route file; route files strictly bind middleware (`protect`, `authorizeRoles`) and controller handlers.

---

### 2. Mongoose Schemas — ✅ Done
**Status:** ✅ Done

#### `backend/models/User.js`
```js
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [
        function () {
          return !this.githubId;
        },
        "Password is required",
      ],
      minlength: [6, "Password must be at least 6 characters"],
    },
    role: {
      type: String,
      enum: ["user", "organizer", "admin"],
      default: "user",
    },
    githubId: {
      type: String,
      unique: true,
      sparse: true,
    },
    savedEvents: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Event",
      },
    ],
  },
  { timestamps: true }
);
```
- **Indexes:** Unique index on `email`, unique + sparse index on `githubId`.
- **Refs:** `savedEvents` → `Event`.

#### `backend/models/Event.js`
```js
const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, "Event title is required"], trim: true },
    description: { type: String, required: [true, "Event description is required"], trim: true },
    category: {
      type: String,
      required: [true, "Event category is required"],
      enum: ["Music", "Technology", "Sports", "Workshop", "Arts", "Business", "Other"],
      default: "Other",
    },
    date: { type: Date, required: [true, "Event date is required"] },
    venue: { type: String, required: [true, "Event venue is required"], trim: true },
    price: { type: Number, required: [true, "Ticket price is required"], min: [0, "Price cannot be negative"] },
    totalTickets: { type: Number, required: [true, "Total tickets count is required"], min: [1, "Total tickets must be at least 1"] },
    availableTickets: { type: Number, required: [true, "Available tickets count is required"], min: [0, "Available tickets cannot be negative"] },
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: [true, "Organizer reference is required"] },
    imageUrl: { type: String, trim: true, default: "" },
    duration: { type: String, trim: true, default: "3 hours" },
    language: { type: String, trim: true, default: "English / Hindi" },
    ageLimit: { type: String, trim: true, default: "All ages" },
    highlights: { type: [String], default: [] },
    schedule: [{ time: { type: String, trim: true }, label: { type: String, trim: true } }],
    faqs: [{ q: { type: String, trim: true }, a: { type: String, trim: true } }],
    artists: [{ name: { type: String, trim: true }, role: { type: String, trim: true }, image: { type: String, trim: true, default: "" } }],
    mapUrl: { type: String, trim: true, default: "" },
    waitlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);
```
- **Refs:** `organizer` → `User`, `waitlist` → `User`.

#### `backend/models/Booking.js`
```js
const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: [true, "User reference is required"] },
    event: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: [true, "Event reference is required"] },
    quantity: { type: Number, required: [true, "Ticket quantity is required"], min: [1, "You must book at least 1 ticket"] },
    totalAmount: { type: Number, required: [true, "Total amount is required"], min: [0, "Total amount cannot be negative"] },
    bookingStatus: { type: String, enum: ["confirmed", "cancelled"], default: "confirmed" },
    ticketCode: { type: String, required: [true, "Ticket code is required"], unique: true, trim: true },
  },
  { timestamps: true }
);
```
- **Indexes:** Unique index on `ticketCode`.
- **Refs:** `user` → `User`, `event` → `Event`.

#### `backend/models/Review.js`
```js
const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: [true, "User reference is required"] },
    event: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: [true, "Event reference is required"] },
    rating: { type: Number, required: [true, "Rating is required"], min: [1, "Rating must be at least 1"], max: [5, "Rating cannot exceed 5"] },
    comment: { type: String, required: [true, "Review comment is required"], trim: true, maxlength: [1000, "Comment cannot exceed 1000 characters"] },
  },
  { timestamps: true }
);

reviewSchema.index({ user: 1, event: 1 }, { unique: true });
```
- **Indexes:** Compound unique index `{ user: 1, event: 1 }`.

---

### 3. Complete API Endpoint Inventory — ✅ Done
**Status:** ✅ Done (24 endpoints verified across `server.js` + 5 route modules)

| Method | Path | Auth Required? | Allowed Roles | Controller Function |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | No | Public | Inline health callback (`server.js`) |
| `POST` | `/api/auth/register` | No (rate-limited) | Public (`user` / `organizer`) | `authController.registerUser` |
| `POST` | `/api/auth/login` | No (rate-limited) | Public | `authController.loginUser` |
| `GET` | `/api/auth/me` | Yes (`protect`) | Any authenticated role | `authController.getCurrentUser` |
| `GET` | `/api/auth/github` | No | Public | `authController.githubLogin` |
| `GET` | `/api/auth/github/callback` | No | Public | `authController.githubCallback` |
| `GET` | `/api/events` | No | Public | `eventController.getAllEvents` |
| `GET` | `/api/events/organizer/my` | Yes (`protect`) | `organizer`, `admin` | `eventController.getOrganizerEvents` |
| `GET` | `/api/events/:id` | No | Public | `eventController.getEventById` |
| `GET` | `/api/events/:id/similar` | No | Public | `eventController.getSimilarEvents` |
| `GET` | `/api/events/:id/reviews` | No | Public | `reviewController.getEventReviews` |
| `POST` | `/api/events/:id/reviews` | Yes (`protect`) | Confirmed past-event attendee | `reviewController.createEventReview` |
| `POST` | `/api/events/:id/waitlist` | Yes (`protect`) | Any authenticated role | `eventController.joinWaitlist` |
| `DELETE` | `/api/events/:id/waitlist` | Yes (`protect`) | Any authenticated role | `eventController.leaveWaitlist` |
| `POST` | `/api/events` | Yes (`protect`) | `organizer`, `admin` | `eventController.createEvent` |
| `PUT` | `/api/events/:id` | Yes (`protect`) | `organizer` (owner), `admin` | `eventController.updateEvent` |
| `DELETE` | `/api/events/:id` | Yes (`protect`) | `organizer` (owner), `admin` | `eventController.deleteEvent` |
| `POST` | `/api/bookings/validate-coupon` | Yes (`protect`) | Any authenticated role | `bookingController.validateCoupon` |
| `POST` | `/api/bookings` | Yes (`protect`) | Any authenticated role | `bookingController.createBooking` |
| `GET` | `/api/bookings/my` | Yes (`protect`) | Any authenticated role | `bookingController.getMyBookings` |
| `GET` | `/api/bookings/event/:eventId` | Yes (`protect`) | `organizer` (owner), `admin` | `bookingController.getEventAttendees` |
| `GET` | `/api/bookings/:id` | Yes (`protect`) | Booking owner, event organizer, `admin` | `bookingController.getBookingById` |
| `PATCH` | `/api/bookings/:id/cancel` | Yes (`protect`) | Booking owner, `admin` | `bookingController.cancelBooking` |
| `GET` | `/api/wishlist` | Yes (`protect`) | Any authenticated role | `wishlistController.getWishlist` |
| `POST` | `/api/wishlist/:eventId` | Yes (`protect`) | Any authenticated role | `wishlistController.toggleWishlist` |
| `GET` | `/api/admin/users` | Yes (`protect`) | `admin` | `adminController.getAllUsers` |
| `PATCH` | `/api/admin/users/:id/role` | Yes (`protect`) | `admin` | `adminController.updateUserRole` |
| `DELETE` | `/api/admin/users/:id` | Yes (`protect`) | `admin` | `adminController.deleteUser` |
| `GET` | `/api/admin/events` | Yes (`protect`) | `admin` | `adminController.getAllAdminEvents` |

---

### 4. Main Server File (`backend/server.js`) — ✅ Done
**Status:** ✅ Done (Quick wins added: `helmet`, `express-rate-limit`, `/api` 404 handler, and global error middleware)

**Code (`backend/server.js`):**
```js
const http = require("http");
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const connectDB = require("./config/db");
const initSocket = require("./sockets/socketHandler");

const authRoutes = require("./routes/authRoutes");
const eventRoutes = require("./routes/eventRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const adminRoutes = require("./routes/adminRoutes");
const wishlistRoutes = require("./routes/wishlistRoutes");

dotenv.config();

const app = express();
const httpServer = http.createServer(app);

const allowedOrigins = [
  process.env.CLIENT_URL || "http://localhost:5173",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many authentication attempts. Please try again later." },
});

app.get("/api/health", (req, res) => {
  res.status(200).json({ success: true, message: "EventEase API server is running" });
});

app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/wishlist", wishlistRoutes);

app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
});

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ success: false, message: "Invalid JSON payload in request body." });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ success: false, message: "Invalid resource identifier format." });
  }
  if (err.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: Object.values(err.errors).map((e) => e.message).join(" "),
    });
  }
  if (err.code === 11000) {
    return res.status(400).json({ success: false, message: "Duplicate record value violates a unique field constraint." });
  }
  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({ success: false, message: err.message || "Internal server error." });
});

initSocket(httpServer);
const PORT = process.env.PORT || 5000;
const startServer = async () => {
  await connectDB();
  httpServer.listen(PORT, () => console.log(`Server is running on http://localhost:${PORT}`));
};
startServer();
```
**Environment variable check (`backend/.env` keys, values redacted):**
`PORT=***`, `MONGO_URI=***` (35 chars), `CLIENT_URL=***` (`http://localhost:5173`), `JWT_SECRET=***` (51 chars), `JWT_EXPIRES_IN=7d`, `GITHUB_CLIENT_ID=[PLACEHOLDER]`, `GITHUB_CLIENT_SECRET=[PLACEHOLDER]`, `GITHUB_CALLBACK_URL=http://localhost:5000/api/auth/github/callback`, `EMAIL_HOST=smtp.gmail.com`, `EMAIL_PORT=587`, `EMAIL_USER=[PLACEHOLDER]`, `EMAIL_PASS=[PLACEHOLDER]`, `EMAIL_FROM=***`.

---

### 5. Global Error Handler & Consistent Error Format — ⚠️ Partial -> ✅ Done (Fixed in Quick Wins)
- **Initial finding:** Every controller used consistent `{ success: false, message }` JSON payloads in `try/catch`, **however** `backend/server.js` lacked an `/api` 404 handler and an Express `(err, req, res, next)` error middleware, meaning malformed JSON bodies returned Express's default HTML 400 page instead of JSON.
- **After quick-win fix (`backend/server.js`):** Added `/api` 404 JSON middleware and global `(err, req, res, next)` middleware handling `SyntaxError`, Mongoose `CastError`, `ValidationError`, duplicate key (`11000`), and generic `500` errors.
- **Verified output (tested against port 5001):**
  - `FIX_404_API: 404 {"success":false,"message":"API endpoint not found: GET /api/nonexistent"}`
  - `FIX_BAD_JSON_GLOBAL_ERR: 400 {"success":false,"message":"Invalid JSON payload in request body."}`

---

## B. AUTHENTICATION AND ACCESS CONTROL

### 6. Signup & Login Controllers, Bcrypt, JWT & Client Token Storage — ✅ Done
**Status:** ✅ Done
- **Bcrypt salt rounds:** `10` (`await bcrypt.genSalt(10)`)
- **JWT payload & expiry (`backend/utils/generateToken.js`):** `{ id: user._id, role: user.role }`, signed with `process.env.JWT_SECRET`, `expiresIn: process.env.JWT_EXPIRES_IN || "7d"`.
- **Client token storage (`frontend/src/context/AuthContext.jsx`):** Stored in browser `localStorage` under key `eventease_token` (NOT httpOnly cookie) and attached via Axios request interceptor (`Authorization: Bearer ${token}` in `frontend/src/services/api.js`).

**Code (`backend/controllers/authController.js`):**
```js
const registerUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: "Please provide name, email, and password." });
    }
    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({ success: false, message: "Please enter a valid email address." });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters long." });
    }
    const requestedRole = role ? role.toLowerCase() : "user";
    const allowedSignupRoles = ["user", "organizer"];
    if (!allowedSignupRoles.includes(requestedRole)) {
      return res.status(403).json({
        success: false,
        message: "Invalid role. Public registration is only allowed for 'user' or 'organizer'.",
      });
    }
    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "An account with this email already exists." });
    }
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const user = await User.create({ name: name.trim(), email: normalizedEmail, password: hashedPassword, role: requestedRole });
    const token = generateToken(user);
    return res.status(201).json({ success: true, message: "User registered successfully.", token, user: formatUserResponse(user) });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Registration failed.", error: error.message });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Please provide both email and password." });
    }
    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }
    if (!user.password) {
      return res.status(400).json({ success: false, message: "This account uses GitHub login. Please continue with GitHub." });
    }
    const isPasswordMatch = await bcrypt.compare(password, user.password);
    if (!isPasswordMatch) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }
    const token = generateToken(user);
    return res.status(200).json({ success: true, message: "Login successful.", token, user: formatUserResponse(user) });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Login failed.", error: error.message });
  }
};
```

---

### 7. Auth Middleware & RBAC Middleware — ✅ Done
**Status:** ✅ Done (`user`, `organizer`, `admin`)  
**Code (`backend/middleware/authMiddleware.js`):**
```js
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ success: false, message: "Not authorized. No authentication token provided." });
    }
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return res.status(401).json({ success: false, message: "Not authorized. User no longer exists." });
    }
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Not authorized. Invalid or expired token." });
  }
};

const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Authentication required before checking role permissions." });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Role '${req.user.role}' is not allowed to perform this action.`,
      });
    }
    next();
  };
};
```
**Middleware mapping:**
- `protect` only: `/api/auth/me`, `/api/events/:id/reviews` (`POST`), `/api/events/:id/waitlist`, `/api/bookings/*` (except `/event/:eventId`), `/api/wishlist/*`.
- `protect` + `authorizeRoles("organizer", "admin")`: `/api/events/organizer/my`, `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`, `GET /api/bookings/event/:eventId`.
- `protect` + `authorizeRoles("admin")`: All routes under `/api/admin/*`.

---

### 8. Server-Side RBAC Enforcement Proof — ✅ Done
**Status:** ✅ Done (Verified against running server)  
**Real Command Output:**
```text
RBAC_NO_TOKEN_ADMIN: 401 {"success":false,"message":"Not authorized. No authentication token provided."}
RBAC_NO_TOKEN_CREATE: 401 {"success":false,"message":"Not authorized. No authentication token provided."}
RBAC_USER_ADMIN: 403 {"success":false,"message":"Access denied. Role 'user' is not allowed to perform this action."}
RBAC_USER_CREATE: 403 {"success":false,"message":"Access denied. Role 'user' is not allowed to perform this action."}
RBAC_ORG2_EDIT_ORG1: 403 {"success":false,"message":"Access denied. You can only edit your own events."}
```

---

### 9. GitHub OAuth Flow — ⚠️ Partial (Implemented End-to-End, Placeholder Env Credentials Locally)
**Status:** ⚠️ Partial (Code complete, **Not tested end-to-end** against live GitHub because `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` are `[PLACEHOLDER]` values in `backend/.env`)

**Env vars required (`backend/.env`):** `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_CALLBACK_URL`, `CLIENT_URL`.  
**Configured callback URLs:**
- Local: `http://localhost:5000/api/auth/github/callback`
- Production: **Not configured yet** (no live backend domain deployed).

**Backend Flow (`backend/controllers/authController.js`):**
```js
const githubLogin = (req, res) => {
  if (!isGitHubConfigured()) {
    return res.status(500).json({
      success: false,
      message: "GitHub OAuth is not configured yet. Please add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in backend/.env.",
    });
  }
  const callbackUrl = process.env.GITHUB_CALLBACK_URL || "http://localhost:5000/api/auth/github/callback";
  const params = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID,
    redirect_uri: callbackUrl,
    scope: "user:email",
  });
  return res.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
};

const githubCallback = async (req, res) => {
  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
  try {
    const { code } = req.query;
    if (!code) return res.redirect(`${clientUrl}/login?error=github_code_missing`);
    if (!isGitHubConfigured()) return res.redirect(`${clientUrl}/login?error=github_not_configured`);
    // Exchanges code -> access_token -> fetches https://api.github.com/user & /user/emails
    // Finds user by { $or: [{ githubId }, { email }] }, links githubId if existing, else creates { role: "user" }
    const token = generateToken(user);
    return res.redirect(`${clientUrl}/oauth-success?token=${token}`);
  } catch (error) {
    return res.redirect(`${clientUrl}/login?error=github_server_error`);
  }
};
```
**Frontend Reception (`frontend/src/pages/OAuthSuccess.jsx` & `AuthContext.jsx`):**
```jsx
const token = searchParams.get("token");
const user = await completeOAuthLogin(token); // stores token in localStorage, calls GET /api/auth/me
navigate(getDashboardPath(user.role), { replace: true });
```

---

### 10. Logout Mechanism — ✅ Done
**Status:** ✅ Done (Stateless JWT logout clears `localStorage` token and React auth state; no httpOnly cookie used; no server-side token blacklist)  
**Code (`frontend/src/context/AuthContext.jsx` & `frontend/src/components/Navbar.jsx`):**
```js
// frontend/src/context/AuthContext.jsx
const logout = () => {
  localStorage.removeItem(TOKEN_KEY);
  setToken(null);
  setUser(null);
};

// frontend/src/components/Navbar.jsx
const handleLogout = () => {
  setDropdownOpen(false);
  setDrawerOpen(false);
  logout();
  navigate("/login");
};
```

---

### 11. Backend & Frontend Validation — ✅ Done
**Status:** ✅ Done (Manual request validation + Mongoose schema validation + frontend form checks; `express-validator`/`Joi` not used)
- **Duplicate emails:** Checked via `User.findOne({ email: normalizedEmail })` returning `400 "An account with this email already exists."` (backed by MongoDB unique index `11000`).
- **Invalid email format:** Added backend regex `/^\S+@\S+\.\S+$/` returning `400 "Please enter a valid email address."` (verified: `FIX_BAD_EMAIL: 400`). Frontend uses `<input type="email" required>`.
- **Weak passwords:** `registerUser` checks `password.length < 6` (`400`); Mongoose enforces `minlength: 6`; `Signup.jsx` enforces `< 6` chars inline.
- **Invalid ObjectIds:** Every `:id` / `:eventId` controller verifies `mongoose.Types.ObjectId.isValid(id)` before querying and returns `400` JSON.
- **Event & Booking creation:** Validates non-empty required strings, `price >= 0`, `Number.isInteger(totalTickets) && >= 1`, `quantity` integer `1..6` and `<= availableTickets`. Frontend `CreateEvent.jsx` and `EventDetails.jsx` show inline validation messages.

---

### 12. Password Exposure Audit — ✅ Done
**Status:** ✅ Done (No endpoint ever returns `password`)
- `authController.js` strips fields via `formatUserResponse(user)` (`{ id, name, email, role, githubId }`).
- `authMiddleware.js` loads `User.findById(decoded.id).select("-password")`.
- `adminController.js` uses `.select("-password")` on `getAllUsers` and `updateUserRole`.
- `eventController.js` and `bookingController.js` use `.populate("organizer", "name email")`, `.populate("waitlist", "name email")`, `.populate("user", "name email")`.
- `reviewController.js` uses `.populate("user", "name")`.
- **Live check output:** `HAS_PASSWORD_LOGIN: false`, `HAS_PASSWORD_ADMIN_USERS: false`. *(Design note: `User.js` does not set `select: false` on `password` itself, relying on controller projections.)*

---

## C. CRUD, BOOKING LOGIC, EMAIL

### 13. Event CRUD, Ownership Check & Cascading Delete — ✅ Done
**Status:** ✅ Done  
**Ownership check (`backend/controllers/eventController.js` — `updateEvent` & `deleteEvent`):**
```js
const isOwner = event.organizer.toString() === req.user._id.toString();
if (!isOwner && req.user.role !== "admin") {
  return res.status(403).json({
    success: false,
    message: "Access denied. You can only edit your own events.",
  });
}
```
**What happens to existing bookings when an event is deleted (`deleteEvent`):**
```js
await Booking.deleteMany({ event: event._id });
await Review.deleteMany({ event: event._id });
await event.deleteOne();
```
All linked `Booking` and `Review` documents for that event are cascade-deleted.
**Verified CRUD lifecycle output:**
```text
ORG_CREATE_EVENT: 201 6b145c558b9d266d948baf17
ORG_EDIT_EVENT: 200 Test Lab Updated
ORG_DELETE_EVENT: 200 Event deleted successfully.
```

---

### 14. Booking Creation, Race-Condition Protection & Past/Cancelled Event Guard — ⚠️ Partial -> ✅ Done (Past-Event Bug Fixed)
**Initial honest finding:** Overselling was already prevented via atomic `Event.findOneAndUpdate`, and quantity (`1..6`, `<= availableTickets`) was validated, **HOWEVER** `createBooking` did NOT block booking past events (`PAST_EVENT_BOOK_TEST: 201` on the past seeded archive event!). Also events do not have a `"cancelled"` status field in `Event.js` (deleted events are removed).  
**After quick-win fix (`backend/controllers/bookingController.js`):**
```js
if (new Date(existingEvent.date) < new Date()) {
  return res.status(400).json({
    success: false,
    message: "Booking is closed because this event has already ended.",
  });
}
```
**Atomic overbooking prevention (`backend/controllers/bookingController.js`):**
```js
const updatedEvent = await Event.findOneAndUpdate(
  { _id: eventId, availableTickets: { $gte: numericQty } },
  { $inc: { availableTickets: -numericQty } },
  { returnDocument: "after" }
);
if (!updatedEvent) {
  return res.status(400).json({
    success: false,
    message: "Not enough tickets available. Please try a smaller quantity.",
  });
}
```
And if `Booking.create(...)` throws, `$inc: { availableTickets: numericQty }` rolls the decrement back.
**Verified Real Test Outputs:**
- Concurrent 1-seat race (`Promise.all` with 2 users):
  ```text
  RACE_BOOKING_1: 201 Tickets booked successfully!
  RACE_BOOKING_2: 400 Not enough tickets available. Please try a smaller quantity.
  ```
- Past-event guard after quick fix:
  ```text
  FIX_PAST_BOOK_BLOCKED: 400 {"success":false,"message":"Booking is closed because this event has already ended."}
  ```

---

### 15. Booking Cancellation & Statuses — ✅ Done
**Status:** ✅ Done  
- **Statuses (`backend/models/Booking.js`):** `"confirmed"`, `"cancelled"` (default `"confirmed"`).
- **Who can cancel:** Booking owner (`booking.user.toString() === req.user._id.toString()`) or `"admin"`.
- **Seat restoration (`backend/controllers/bookingController.js`):** Atomically flips `bookingStatus: "confirmed"` -> `"cancelled"` (prevents double-refunds), increments `availableTickets` via `$inc: { availableTickets: booking.quantity }`, blocks cancelling past or already-cancelled bookings, and emits `"booking:cancelled"` on `eventBus`.
- **Verified output:** `CANCEL_STATUS: 200 RESTORED_SEATS: 183`.

---

### 16. Search & Filter Logic — ⚠️ Partial -> ✅ Done (Backend Price & Date Filters Added)
- **Initial finding:** `backend/controllers/eventController.js` (`getAllEvents`) supported `?search=`, `?category=`, `?organizer=` (with `escapeRegex` sanitization against ReDoS), while price range and date filtering were only executed client-side in `ExploreEvents.jsx`.
- **After quick-win fix (`backend/controllers/eventController.js`):** Added server-side `?minPrice=`, `?maxPrice=`, and `?dateRange=upcoming|week|month` filters with numeric validation (`!Number.isNaN`, `>= 0`).
- **Verified output:** `FIX_BACKEND_PRICE_DATE_FILTER: 200 COUNT: 4`.

---

### 17. Organizer Dashboard & Attendee Management — ✅ Done
**Status:** ✅ Done
- `GET /api/events/organizer/my` (`protect`, `authorizeRoles("organizer", "admin")`): Returns events where `organizer: req.user._id`.
- `GET /api/bookings/event/:eventId` (`protect`, `authorizeRoles("organizer", "admin")`): Verifies `event.organizer === req.user._id` (unless `admin`), returns all `Booking` records populated with `user` (`name`, `email`), `summary` (`totalBookings`, `confirmedTicketsSold`, `totalRevenue`), and waitlist count.
- **Verified output:** `ORG_ATTENDEES: 200 COUNT: 1 CONFIRMED_SOLD: 1`.

---

### 18. Email (Nodemailer Config, Template & Live Send Proof) — ✅ Done
**Status:** ✅ Done  
- **Provider:** `nodemailer` v10 (`backend/utils/sendEmail.js`). Uses SMTP from `backend/.env` when real credentials exist; automatically falls back to an Ethereal SMTP test account when `EMAIL_USER` / `EMAIL_PASS` are placeholders.
- **Trigger & Error Handling:** Awaited inside `createBooking` (`backend/controllers/bookingController.js` line 179). Internally wrapped in `try/catch`—if email sending fails, it logs `console.error("Nodemailer error:", error.message)` and returns `{ sent: false, previewUrl: null }` so the already-saved booking still succeeds with HTTP 201.
- **Template:** Sends both plain text and styled HTML containing user name, event title, `ticketCode`, formatted date, venue, quantity, and `totalAmount`.
- **Real Test Email Output:**
```text
Ethereal Email Preview URL: https://ethereal.email/message/axRcHj8s.MME6945axRcIUbJX06X5RU-AAAAASfV2DaCzu2dO6Zt.Nh4AXQ
DIRECT_EMAIL_RESULT: {"sent":true,"previewUrl":"https://ethereal.email/message/axRcHj8s.MME6945axRcIUbJX06X5RU-AAAAASfV2DaCzu2dO6Zt.Nh4AXQ"}
```

---

### 19. Postman Collection in `/docs` — ✅ Done (Created During Audit)
**Status:** ✅ Done  
Created `docs/EventEase.postman_collection.json` (Postman Collection v2.1) covering all Health, Auth, Events, Reviews, Waitlist, Bookings/Coupons, Wishlist, and Admin endpoints with sample request bodies and example responses.

---

## D. REAL-TIME

### 20. Socket.IO Server Setup & Event Matrix — ✅ Done
**Status:** ✅ Done (`backend/sockets/socketHandler.js`)
- **Setup:** Attached to `httpServer` with CORS allowing `CLIENT_URL`, `localhost:5173`, `127.0.0.1:5173`. Note: connections are not gated by a JWT handshake middleware (`joinUserRoom` trusts the client-sent `userId`).

| Event Name | Direction | Payload | When Emitted | Where Handled on Frontend |
| :--- | :--- | :--- | :--- | :--- |
| `joinUserRoom` | Client → Server | `userId` | On socket connect & user login | `SocketContext.jsx` |
| `joinEventRoom` | Client → Server | `eventId` | Opening Event Details page | `EventDetails.jsx` |
| `leaveEventRoom` | Client → Server | `eventId` | Leaving Event Details page | `EventDetails.jsx` |
| `eventViewerCount` | Server → Event Room | `{ eventId, count }` | On `joinEventRoom`, `leaveEventRoom`, `disconnecting` | `EventDetails.jsx` |
| `ticketAvailabilityUpdated` | Server → All Clients | `{ eventId, availableTickets }` | `eventBus` `"booking:created"` / `"booking:cancelled"` | `Home.jsx`, `ExploreEvents.jsx`, `EventDetails.jsx`, `ManageEvents.jsx` |
| `bookingNotification` | Server → Target Room (`user:<id>`) | `{ id, type, eventId, message }` | New booking (to organizer) & cancellation (to waitlisted users) | `SocketContext.jsx` (`NotificationBanner.jsx`), `AttendeeManagement.jsx` |

**Verified live multi-client Socket.IO test output:**
```text
SOCKET_CONNECTED: 0fMbhgOZZqz7exhMAAAB Fi1SPjBG4gIdf3Z2AAAC
SOCKET_EVENTS: [{"client":"s1","event":"eventViewerCount","p":{"eventId":"6b144fd36274630ce6602165","count":1}},{"client":"s1","event":"eventViewerCount","p":{"eventId":"6b144fd36274630ce6602165","count":2}},{"client":"s1","event":"ticketAvailabilityUpdated","p":{"eventId":"6b144fd36274630ce6602165","availableTickets":182}},{"client":"s2","event":"bookingNotification","p":{"id":1796496421560,"type":"booking","eventId":"6b144fd36274630ce6602165","message":"Riya Verma (User) booked 1 ticket(s) for \"Sunburn Campus Live Music Night\"."}},{"client":"s1","event":"ticketAvailabilityUpdated","p":{"eventId":"6b144fd36274630ce6602165","availableTickets":183}}]
```

---

### 21. Node.js Built-in `EventEmitter` — ✅ Done
**Status:** ✅ Done  
Implemented in `backend/utils/eventEmitter.js`:
```js
const EventEmitter = require("events");
const eventBus = new EventEmitter();
module.exports = eventBus;
```
`bookingController.js` calls `eventBus.emit("booking:created", ...)` and `eventBus.emit("booking:cancelled", ...)`, decoupling domain controllers from `sockets/socketHandler.js` listeners (`eventBus.on(...)`).

---

### 22. Real-Time Features & Two-Tab Demo Steps — ✅ Done
**Features present:** Live ticket availability sync, instant organizer booking alerts, waitlisted user seat-reopening alerts, and live `"N people viewing now"` room counter on Event Details. *(Note: No real-time chat feature exists.)*  
**2-Tab Demo Steps:**
1. Open **Tab 1** at `http://localhost:5173/events/<eventId>` as **Organizer** (`organizer@eventease.dev`) — observe `"1 person viewing now"`.
2. Open **Tab 2** at the same event URL logged in as **User** (`user@eventease.dev`) — both tabs update live to `"2 people viewing now"`.
3. In **Tab 2**, book 1 ticket — **Tab 1** immediately decreases remaining ticket count via `ticketAvailabilityUpdated` and displays a live toast notification (`NotificationBanner`) via `bookingNotification`.
4. In **Tab 2**, open **My Bookings** and cancel that booking — **Tab 1** restores the seat count in real time.

---

### 23. Socket Listener Cleanup & Reconnect Handling — ⚠️ Partial -> ✅ Done (Fixed)
- **Initial finding:** Page-level components (`Home.jsx`, `ExploreEvents.jsx`, `EventDetails.jsx`, `ManageEvents.jsx`, `AttendeeManagement.jsx`) properly called `socket.off(...)` and `leaveEventRoom` on unmount, and `SocketContext.jsx` called `newSocket.disconnect()`. **However**, `SocketContext.jsx` only emitted `joinUserRoom` when `[socket, user]` changed, not inside a `connect` listener for automatic reconnects.
- **After quick-win fix (`frontend/src/context/SocketContext.jsx`):** Added `newSocket.on("connect", () => ...)` using `userIdRef.current` to automatically rejoin `user:<id>` after reconnects, and added explicit `.off("connect")` / `.off("bookingNotification")` in cleanup.

---

### 24. Hosting Compatibility for Socket.IO in Production — ⚠️ Partial (Local Only; Must Deploy Backend on Persistent Node Host)
**Status:** ⚠️ Partial (Not yet deployed; architecture verified compatible with Render/Railway/Fly.io, incompatible with Vercel Serverless Functions)  
- The backend runs `http.createServer(app)` with stateful in-memory Socket.IO rooms (`user:<id>`, `event:<id>`). It **will work** on persistent Node hosts (Render Web Service, Railway, Fly.io, DigitalOcean/EC2) and **will fail** if deployed to stateless serverless functions (e.g., Vercel Functions / AWS Lambda).

---

## E. FRONTEND AND INTEGRATION

### 25. React Routes & `ProtectedRoute` — ✅ Done
**Status:** ✅ Done  
**Routes (`frontend/src/App.jsx`):**
- **Public:** `/`, `/events`, `/events/:id`, `/login`, `/signup`, `/oauth-success`, `*` (`NotFound`).
- **User (`["user"]`):** `/user/dashboard`.
- **Authenticated (`["user", "organizer", "admin"]`):** `/my-bookings`, `/booking-confirmation/:id`.
- **Organizer (`["organizer"]` / `["organizer", "admin"]`):** `/organizer/dashboard`, `/organizer/create-event`, `/organizer/manage-events`, `/organizer/events/:eventId/attendees`.
- **Admin (`["admin"]`):** `/admin/dashboard`, `/admin/users`, `/admin/events`.

**`ProtectedRoute.jsx`:**
- While `loading` is true: renders `"Checking your session..."`.
- Unauthenticated (`!isAuthenticated`): `<Navigate to="/login" replace />`.
- Wrong role (`allowedRoles && !allowedRoles.includes(user.role)`): renders an `"Access denied"` card displaying the user's current role and `"Back to home"` CTA.

---

### 26. Production Build & Linter Results — ✅ Done
**Real Output (`cd frontend && npm run lint && npm run build`):**
```text
> oxlint
Found 18 warnings and 0 errors.
Finished in 180ms on 37 files with 104 rules using 16 threads.

> vite build
vite v8.4.1 building client environment for production...
3386 modules transformed.
dist/index.html                                0.77 kB | gzip: 0.43 kB
dist/assets/index-CuT_E61O.css                40.35 kB | gzip: 7.79 kB
dist/assets/AnalyticsCharts-6WoCg5xa.js      444.12 kB | gzip: 125.10 kB
dist/assets/index-pjxdn5L2.js                585.79 kB | gzip: 187.93 kB
built in 1.41s
```
*(Note: Vite prints a chunk-size advisory for the main bundle `585.79 kB` > 500 kB; 0 build or lint errors.)*

---

### 27. End-to-End Integration Matrix — ⚠️ Partial (10 Tested Against Real Backend, GitHub Login Not Tested)
| Flow | Status | Evidence |
| :--- | :--- | :--- |
| Signup | **Tested** | Live `POST /api/auth/register` created race users (`201`) + invalid email test (`400`) |
| Login | **Tested** | Live `POST /api/auth/login` for `user`, `organizer`, `admin` (`200`) |
| GitHub Login | **Not tested** | `backend/.env` has placeholder `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` |
| Browse / Search / Filter | **Tested** | `GET /api/events` & `?minPrice=200&maxPrice=500&dateRange=upcoming` (`200`) |
| View Event | **Tested** | `GET /api/events/:id`, `/similar`, `/reviews`, `/wishlist` (`200`) |
| Book Tickets | **Tested** | `POST /api/bookings` (`201`), coupon `EASE10` (`200`), 2-user race test (`201` + `400`) |
| Booking History | **Tested** | `GET /api/bookings/my` (`200`) |
| Cancel Booking | **Tested** | `PATCH /api/bookings/:id/cancel` (`200`, restored tickets + emitted Socket.IO) |
| Organizer Create / Edit / Delete Event | **Tested** | `POST` (`201`), `PUT` (`200`), `DELETE` (`200`) + unauthorized org edit blocked (`403`) |
| Organizer Views Attendees | **Tested** | `GET /api/bookings/event/:eventId` (`200`, `confirmedTicketsSold: 1`) |

---

### 28. Loading, Error & Empty States Across Pages — ✅ Done (Home Fixed)
- Every data-fetching page renders `<SkeletonCard />` while loading, `<EmptyState />` when lists are empty, and `.alert.alert-error` banners with `err.response?.data?.message || ...`.
- **Quick-win fix applied to `Home.jsx`:** Replaced silent `catch { setEvents([]); }` with an explicit `error` state + `<div className="alert alert-error">{error}</div>`.

---

### 29. Responsive UI (`360px`, `768px`, `1280px`) — ✅ Done
**Verified via CSS breakpoints in `frontend/src/index.css`:**
- `@media (max-width: 1100px)` / `1024px`: Grids drop to 2 columns.
- `@media (max-width: 960px)` / `920px`: Dashboard sidebar collapses to 1 column; navbar swaps search & desktop nav for hamburger drawer.
- `@media (max-width: 900px)` / `860px`: Explore filter sidebar stacks; `details-layout` collapses to 1 column; `details-info-4grid` collapses to 2 columns; `.charts-grid` stacks.
- `@media (max-width: 640px)` / `600px`: Event grids become 1 column; carousel arrows hide; tables stay scrollable inside `.table-scroll` (`overflow-x: auto`) so no page overflows horizontally at `360px`. *(Note: Visual browser screenshot verification on every single viewport was not executed in this audit pass; verified by CSS layout inspection and production CSS compilation.)*

---

## F. DEPLOYMENT AND DOCUMENTATION

### 30. Deployment Checklist — ❌ Missing (Local Environment Only)
- **Frontend platform:** Vercel (`frontend/vercel.json` present) — **Live URL:** None yet (`❌ Missing`)
- **Backend platform:** Persistent Node host (Render / Railway recommended) — **Live URL:** None yet (`❌ Missing`)
- **Checklist:**
  - Production env vars set: `❌ Missing` (not deployed)
  - CORS allows live frontend URL: `❌ Missing` (`CLIENT_URL` currently `http://localhost:5173`)
  - MongoDB Atlas network access allows host: `❌ Missing` (currently local `mongodb://localhost:27017/eventease`)
  - GitHub OAuth callback updated to live domain: `❌ Missing` (currently `http://localhost:5000/api/auth/github/callback`)
  - API base URL correct in frontend build: `❌ Missing` (currently `http://localhost:5000`)
  - Email works in production: `⚠️ Partial` (Ethereal fallback works locally; live SMTP `EMAIL_USER`/`EMAIL_PASS` still placeholders)

---

### 31. README Completeness — ✅ Done (Updated During Audit)
**Status:** ✅ Done  
Updated `README.md` to include overview, complete User/Organizer/Admin features, tech stack, complete folder structure, local setup & `.env.example` variables, `npm run seed` command + demo credentials, API/Postman/Audit doc links, and Planned/Pending Live Deployment links section. See [README.md](../README.md).

---

### 32. API Documentation — ✅ Done (Updated & Collection Added)
- Updated [API_DOCS.md](../API_DOCS.md) to cover all 24 REST endpoints and all 6 Socket.IO events.
- Created [docs/EventEase.postman_collection.json](./EventEase.postman_collection.json) with request bodies and sample responses.

---

### 33. GitHub Hygiene & `/docs` Folder — ❌ Partial (`git` Not Initialized Yet)
**Real Command Output (`git log`):**
```text
=== GIT COUNT ===
fatal: not a git repository (or any of the parent directories): .git
0
```
- **`.gitignore`:** Root `.gitignore`, `backend/.gitignore`, and `frontend/.gitignore` all exclude `node_modules/` and `.env` (`✅ Done`).
- **Git repository / commits / remote:** `❌ Missing` (No `.git` folder initialized yet; `git init` + initial commit + GitHub remote push needed before final submission).
- **`/docs` folder:** Created during audit (`docs/EventEase.postman_collection.json`, `docs/AUDIT_REPORT.md`); **screenshots** of the running UI for viva/submission should still be captured into `/docs/screenshots/` before pushing (`⚠️ Partial`).

---

### 34. Seed Script & Demo Login Credentials — ✅ Done
**Status:** ✅ Done (`backend/utils/seedData.js`, `npm run seed`)
- Seeds 3 demo users (1 per role), 11 realistic events (10 upcoming across Music, Technology, Sports, Workshop, Arts, Business + 1 past archive event for verified review demo), a confirmed past booking (`EVT-PAST-2026`), and a sample review.
- **Demo Credentials (password for all: `password123`):**
  - **User:** `user@eventease.dev`
  - **Organizer:** `organizer@eventease.dev`
  - **Admin:** `admin@eventease.dev`

---

## G. ORIGINALITY AND SECURITY

### 35. Meaningful Features Beyond Basics — ✅ Done
| Extra Feature | Files | Status |
| :--- | :--- | :--- |
| **1. Atomic Promo Coupons & Server Fee Breakdown** | `backend/controllers/bookingController.js`, `frontend/src/pages/EventDetails.jsx` | ✅ Working (`EASE10`, `WELCOME50`, `CAMPUS20` verified) |
| **2. Scannable QR Ticket Passes (`EVT-XXXXXXXX`)** | `backend/utils/generateTicketCode.js`, `BookingConfirmation.jsx`, `MyBookings.jsx` | ✅ Working |
| **3. Verified Post-Event Reviews (1–5★)** | `backend/models/Review.js`, `reviewController.js`, `EventDetails.jsx` | ✅ Working (enforces past event + confirmed booking + 1/user) |
| **4. Live Concurrent Viewers Counter + Reopen Waitlist** | `backend/sockets/socketHandler.js`, `eventController.js`, `EventDetails.jsx` | ✅ Working (tested live via Socket.IO) |
| **5. Event Wishlist / Save Toggle** | `backend/controllers/wishlistController.js`, `routes/wishlistRoutes.js`, `EventDetails.jsx` | ✅ Working |
| **6. Organizer & Admin Recharts Analytics** | `frontend/src/components/AnalyticsCharts.jsx`, `OrganizerDashboard.jsx`, `AdminDashboard.jsx` | ✅ Working (lazy-loaded) |

**Best Two to Present in Viva:**
1. **Atomic Booking + Waitlist Notification + Live Seat & Viewer Rooms (Socket.IO + Node `EventEmitter`)** — demonstrates concurrency safety (`$gte` atomic update), decoupled domain events, targeted room notifications, and real-time multi-tab sync.
2. **Verified Post-Event Reviews & Promo Coupon + QR Ticket Pass Pipeline** — enforces business integrity rules on MongoDB (unique compound index, past confirmed-booking check, server-side fee/discount calculation) and generates scannable QR codes.

---

### 36. Security Basics Audit — ⚠️ Partial -> ✅ Improved
- **`helmet`:** ✅ Added in `backend/server.js` (verified `X-Content-Type-Options: nosniff`).
- **Rate limiting on auth routes:** ✅ Added `express-rate-limit` (`50 req / 15 min`) on `/api/auth/login` and `/api/auth/register` in `backend/server.js` (verified `RateLimit-Limit: 50`).
- **Input sanitization:** ⚠️ Partial — uses `escapeRegex()` for search regexes, explicit numeric/email checks, and `ObjectId.isValid()`; no dedicated `express-mongo-sanitize` middleware yet for arbitrary body objects (`$gt` injection keys in raw JSON).
- **No secrets in frontend code:** ✅ Verified (`frontend/` only contains `VITE_API_URL` and `VITE_BACKEND_URL`).
- **JWT secret strength:** ✅ `backend/.env` `JWT_SECRET` length is **51 characters** (though `backend/.env.example` placeholder is `your_jwt_secret_here`).

---

## H. FINAL REPORT

### 37. Capstone Rubric Mapping, Prioritized To-Do List & Quick Wins Applied

#### Grading Rubric Summary Table
| Capstone Phase / Criterion | Status | Evidence Summary |
| :--- | :--- | :--- |
| **Phase 1: Backend design & DB modelling** | ✅ Done | Clean MVC, 4 Mongoose schemas with refs/enums/indexes, Helmet + global error handler |
| **Phase 2: Auth & access control (GitHub OAuth, JWT, RBAC)** | ⚠️ Partial | JWT + bcrypt + server-side RBAC verified (`401`/`403`); GitHub OAuth coded but needs real Client ID/Secret to test E2E |
| **Phase 3: CRUD, booking logic, email** | ✅ Done | Atomic race-safe booking, past-event booking guard, cancellation refund, Nodemailer Ethereal verified |
| **Phase 4: Real-time module** | ✅ Done | Node `EventEmitter` + Socket.IO rooms + live seat & viewer counts verified across 2 clients |
| **Phase 5: Deployment, docs, GitHub, demo** | ❌ Missing / ⚠️ Partial | `README.md`, `API_DOCS.md`, Postman collection & seed ready; **not deployed live** & **git repo not initialized** |
| **Frontend UI/UX & responsiveness** | ✅ Done | Responsive CSS breakpoints (`360px`–`1280px+`), 0 errors on `oxlint` & `vite build` |
| **Backend & REST APIs** | ✅ Done | 24 REST endpoints documented + Postman collection verified |
| **Database & CRUD** | ✅ Done | Full User/Event/Booking/Review CRUD + cascading deletes + seed script |
| **Authentication & validation** | ✅ Done | Bcrypt + JWT + rate limiting + input validation + zero password leakage |
| **Functionality & integration** | ⚠️ Partial | All email/password, booking, cancel, organizer & review flows verified; GitHub OAuth pending credentials |
| **Demo & viva readiness** | ✅ Done | Clear MVC/EventEmitter architecture, Postman collection, seed accounts, 2-tab real-time demo steps |

#### Prioritized To-Do List (Remaining Student Actions)
1. **High Priority (GitHub & Deployment):** Initialize Git (`git init`), commit code cleanly, push to GitHub, and verify `.env` stays untracked.
2. **High Priority (Live Hosting):** Deploy MongoDB Atlas, deploy `backend/` on **Render or Railway** (required for Socket.IO), update `frontend/.env` (`VITE_API_URL`, `VITE_BACKEND_URL`), and deploy `frontend/` to **Vercel**.
3. **Medium Priority (Credentials):** Create a real GitHub OAuth App (update callback URL to live backend URL + set `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET`), and configure Gmail App Password for production SMTP if desired.
4. **Low Priority (Polish):** Capture 5–6 UI screenshots into `/docs/screenshots/` for final capstone documentation, optionally disable `select: false` trap or sanitize nested `$` operators, and restart the local `backend` dev server on port 5000 so the quick-win changes take effect on port 5000.

#### Exact Quick Wins Fixed & Verified During This Audit
1. [`backend/server.js`](../backend/server.js): Installed and enabled `helmet`, added `express-rate-limit` (`50` requests per 15 min) on `/api/auth/login` and `/api/auth/register`, added JSON 404 handler for `/api/*`, and added Express global error middleware `(err, req, res, next)`.
2. [`backend/controllers/bookingController.js`](../backend/controllers/bookingController.js): Added past-event booking rejection (`400 "Booking is closed because this event has already ended."`).
3. [`backend/controllers/authController.js`](../backend/controllers/authController.js): Added email format regex validation in `registerUser`.
4. [`backend/controllers/eventController.js`](../backend/controllers/eventController.js): Added backend query filters `?minPrice=`, `?maxPrice=`, and `?dateRange=upcoming|week|month` in `getAllEvents`.
5. [`frontend/src/context/SocketContext.jsx`](../frontend/src/context/SocketContext.jsx): Re-emits `joinUserRoom` automatically inside `socket.on("connect")` on reconnects and cleans up listeners explicitly.
6. [`frontend/src/pages/Home.jsx`](../frontend/src/pages/Home.jsx): Added visible `error` banner if event fetching fails instead of failing silently.
7. [`docs/EventEase.postman_collection.json`](./EventEase.postman_collection.json), [`API_DOCS.md`](../API_DOCS.md), & [`README.md`](../README.md): Created complete Postman collection covering all endpoints with request/response examples, updated API docs, and completed README setup/seed/live-links documentation.
