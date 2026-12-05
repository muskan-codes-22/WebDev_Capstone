import { AnimatePresence, motion } from "framer-motion";
import { Bell, Info, X } from "lucide-react";
import { useSocket } from "../context/SocketContext";

export default function NotificationBanner() {
  const socketContext = useSocket();
  const notifications = socketContext?.notifications || [];
  const dismissNotification = socketContext?.dismissNotification;

  if (notifications.length === 0) {
    return null;
  }

  return (
    <div className="toast-stack" aria-live="polite">
      <AnimatePresence>
        {notifications.map((item) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.2 }}
            className={`toast-item card ${
              item.type === "waitlist" ? "toast-waitlist" : ""
            }`}
          >
            <span className="toast-icon" aria-hidden="true">
              {item.type === "waitlist" ? (
                <Bell size={18} />
              ) : (
                <Info size={18} />
              )}
            </span>
            <div className="toast-content">
              <strong>
                {item.type === "waitlist" ? "Tickets available" : "Live update"}
              </strong>
              <p>{item.message}</p>
            </div>
            <button
              type="button"
              className="toast-close"
              onClick={() => dismissNotification(item.id)}
              aria-label="Dismiss notification"
            >
              <X size={16} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
