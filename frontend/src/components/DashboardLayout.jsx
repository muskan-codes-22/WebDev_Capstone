import { NavLink } from "react-router-dom";
import {
  Calendar,
  LayoutDashboard,
  PlusCircle,
  Settings,
  Users,
} from "lucide-react";

const ORGANIZER_LINKS = [
  { to: "/organizer/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/organizer/create-event", label: "Create event", icon: PlusCircle },
  { to: "/organizer/manage-events", label: "Manage events", icon: Settings },
];

const ADMIN_LINKS = [
  { to: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/events", label: "Events", icon: Calendar },
];

export default function DashboardLayout({ role = "organizer", title, subtitle, actions, children }) {
  const links = role === "admin" ? ADMIN_LINKS : ORGANIZER_LINKS;

  return (
    <div className="container">
      <div className="dashboard-shell">
        <aside className="card dashboard-sidebar" aria-label="Dashboard navigation">
          <div className="sidebar-label">
            {role === "admin" ? "Admin Console" : "Organizer Studio"}
          </div>
          <nav className="sidebar-nav">
            {links.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} className="sidebar-link">
                <Icon size={17} aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </aside>

        <div className="dashboard-main">
          <div className="dashboard-head">
            <div>
              <h1>{title}</h1>
              {subtitle && <p className="muted-text">{subtitle}</p>}
            </div>
            {actions && <div className="dashboard-head-actions">{actions}</div>}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
