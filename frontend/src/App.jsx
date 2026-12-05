import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import NotificationBanner from "./components/NotificationBanner";
import ProtectedRoute from "./components/ProtectedRoute";
import SkeletonCard from "./components/SkeletonCard";
import EventDetails from "./pages/EventDetails";
import ExploreEvents from "./pages/ExploreEvents";
import Home from "./pages/Home";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import OAuthSuccess from "./pages/OAuthSuccess";
import Signup from "./pages/Signup";

const UserDashboard = lazy(() => import("./pages/UserDashboard"));
const MyBookings = lazy(() => import("./pages/MyBookings"));
const BookingConfirmation = lazy(() => import("./pages/BookingConfirmation"));
const OrganizerDashboard = lazy(() => import("./pages/OrganizerDashboard"));
const CreateEvent = lazy(() => import("./pages/CreateEvent"));
const ManageEvents = lazy(() => import("./pages/ManageEvents"));
const AttendeeManagement = lazy(() => import("./pages/AttendeeManagement"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const UserManagement = lazy(() => import("./pages/UserManagement"));
const EventManagement = lazy(() => import("./pages/EventManagement"));

const RouteFallback = () => (
  <div className="container">
    <SkeletonCard count={2} />
  </div>
);

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell">
        <Navbar />
        <NotificationBanner />
        <main className="main-content">
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Home />} />
              <Route path="/events" element={<ExploreEvents />} />
              <Route path="/events/:id" element={<EventDetails />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/oauth-success" element={<OAuthSuccess />} />

              {/* User & Authenticated Booking Routes */}
              <Route
                path="/user/dashboard"
                element={
                  <ProtectedRoute allowedRoles={["user"]}>
                    <UserDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-bookings"
                element={
                  <ProtectedRoute allowedRoles={["user", "organizer", "admin"]}>
                    <MyBookings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/booking-confirmation/:id"
                element={
                  <ProtectedRoute allowedRoles={["user", "organizer", "admin"]}>
                    <BookingConfirmation />
                  </ProtectedRoute>
                }
              />

              {/* Organizer Routes */}
              <Route
                path="/organizer/dashboard"
                element={
                  <ProtectedRoute allowedRoles={["organizer"]}>
                    <OrganizerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/organizer/create-event"
                element={
                  <ProtectedRoute allowedRoles={["organizer", "admin"]}>
                    <CreateEvent />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/organizer/manage-events"
                element={
                  <ProtectedRoute allowedRoles={["organizer", "admin"]}>
                    <ManageEvents />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/organizer/events/:eventId/attendees"
                element={
                  <ProtectedRoute allowedRoles={["organizer", "admin"]}>
                    <AttendeeManagement />
                  </ProtectedRoute>
                }
              />

              {/* Admin Routes */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <UserManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/events"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <EventManagement />
                  </ProtectedRoute>
                }
              />

              {/* 404 Fallback */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
}
