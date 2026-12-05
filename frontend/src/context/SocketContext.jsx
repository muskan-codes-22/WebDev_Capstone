import { createContext, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { BACKEND_URL } from "../services/api";
import { useAuth } from "./AuthContext";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const userIdRef = useRef(user?.id);

  useEffect(() => {
    userIdRef.current = user?.id;
  }, [user?.id]);

  useEffect(() => {
    const newSocket = io(BACKEND_URL, {
      withCredentials: true,
    });

    setSocket(newSocket);

    // Rejoin user's personal room automatically on initial connect and reconnects
    newSocket.on("connect", () => {
      if (userIdRef.current) {
        newSocket.emit("joinUserRoom", userIdRef.current);
      }
    });

    newSocket.on("bookingNotification", (notification) => {
      setNotifications((prev) => [notification, ...prev].slice(0, 4));
    });

    return () => {
      newSocket.off("connect");
      newSocket.off("bookingNotification");
      newSocket.disconnect();
    };
  }, []);

  // Join the user's personal Socket.IO room whenever user changes
  useEffect(() => {
    if (socket?.connected && user?.id) {
      socket.emit("joinUserRoom", user.id);
    }
  }, [socket, user]);

  const dismissNotification = (id) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <SocketContext.Provider
      value={{ socket, notifications, dismissNotification }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
