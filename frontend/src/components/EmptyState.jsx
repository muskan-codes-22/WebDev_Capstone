import { CalendarX } from "lucide-react";

export default function EmptyState({
  title = "Nothing here yet",
  description = "Try adjusting your filters or check back soon.",
  icon: Icon = CalendarX,
  action,
}) {
  return (
    <div className="card empty-state-card">
      <div className="empty-state-icon" aria-hidden="true">
        <Icon size={28} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}
