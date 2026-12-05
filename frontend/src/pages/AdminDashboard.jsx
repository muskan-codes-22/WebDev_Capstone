import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, IndianRupee, Ticket, Users } from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import SkeletonCard from "../components/SkeletonCard";
import { fetchAdminEvents, fetchAdminUsers } from "../services/adminService";

const AnalyticsCharts = lazy(() => import("../components/AnalyticsCharts"));

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    users: 0,
    events: 0,
    ticketsSold: 0,
    revenue: 0,
  });
  const [categoryData, setCategoryData] = useState([]);
  const [salesData, setSalesData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadOverview = async () => {
      try {
        const [usersData, eventsData] = await Promise.all([
          fetchAdminUsers(),
          fetchAdminEvents(),
        ]);

        const allUsers = usersData.users || [];
        const allEvents = eventsData.events || [];

        const ticketsSold = allEvents.reduce(
          (sum, ev) => sum + (ev.totalTickets - ev.availableTickets),
          0
        );
        const revenue = allEvents.reduce(
          (sum, ev) =>
            sum + (ev.totalTickets - ev.availableTickets) * ev.price,
          0
        );

        const countsByCat = allEvents.reduce((acc, ev) => {
          acc[ev.category] = (acc[ev.category] || 0) + 1;
          return acc;
        }, {});

        setCategoryData(
          Object.entries(countsByCat).map(([name, count]) => ({ name, count }))
        );
        setSalesData(
          allEvents.slice(0, 6).map((ev) => ({
            name: ev.title.length > 14 ? `${ev.title.slice(0, 14)}…` : ev.title,
            sold: ev.totalTickets - ev.availableTickets,
          }))
        );

        setStats({
          users: allUsers.length,
          events: allEvents.length,
          ticketsSold,
          revenue,
        });
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to load admin overview."
        );
      } finally {
        setLoading(false);
      }
    };

    loadOverview();
  }, []);

  return (
    <DashboardLayout
      role="admin"
      title="Admin overview"
      subtitle="Platform-wide statistics, user management, and event moderation."
      actions={
        <div className="dashboard-head-actions">
          <Link to="/admin/users" className="btn btn-secondary btn-sm">
            Manage users
          </Link>
          <Link to="/admin/events" className="btn btn-primary btn-sm">
            Manage events
          </Link>
        </div>
      }
    >
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <SkeletonCard count={3} />
      ) : (
        <>
          <div className="stats-grid-4">
            <div className="card stat-box">
              <div className="stat-box-head">
                <span>Total events</span>
                <Calendar size={18} aria-hidden="true" />
              </div>
              <strong>{stats.events}</strong>
            </div>

            <div className="card stat-box">
              <div className="stat-box-head">
                <span>Tickets sold</span>
                <Ticket size={18} aria-hidden="true" />
              </div>
              <strong>{stats.ticketsSold}</strong>
            </div>

            <div className="card stat-box">
              <div className="stat-box-head">
                <span>Revenue</span>
                <IndianRupee size={18} aria-hidden="true" />
              </div>
              <strong>Rs. {stats.revenue.toLocaleString("en-IN")}</strong>
            </div>

            <div className="card stat-box">
              <div className="stat-box-head">
                <span>Registered users</span>
                <Users size={18} aria-hidden="true" />
              </div>
              <strong>{stats.users}</strong>
            </div>
          </div>

          {(categoryData.length > 0 || salesData.length > 0) && (
            <Suspense fallback={<SkeletonCard count={2} />}>
              <AnalyticsCharts
                barData={categoryData}
                barDataKey="count"
                barTitle="Events by category"
                lineData={salesData}
                lineDataKey="sold"
                lineTitle="Tickets sold across top events"
              />
            </Suspense>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
