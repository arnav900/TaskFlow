import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { fetchWithAuth } from "../utils/fetchWithAuth";

type NotificationItem = {
  id: number;
  isRead: boolean;
  type: string;
  createdAt: string;
  actor?: { name?: string };
  issue?: { title?: string };
};

export const Topbar: React.FC = () => {
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const navigate = useNavigate();
  const unreadCount = notifications.filter((n) => !n.isRead).length;

    const handleGetNotifs = async () => {
        try {
            const res = await fetchWithAuth(
                `http://localhost:5000/api/notifications/`,
            );
            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.message || "Failed to get notifications");
            }
            const jsonRes = await res.json();
            setNotifications(jsonRes.notifications);
        } catch (error) {
            console.error("Could not fetch notifications:", error);
        }
    };

  const handleNotifClick = async (notif: NotificationItem) => {
    try {
      if (notif.isRead) {
        setIsNotifOpen(false);
        return;
      }
      setNotifications(
        notifications.map((notification) => {
          if (notification.id === notif.id) {
            const copyNotif = { ...notification };
            copyNotif.isRead = true;
            return copyNotif;
          } else return notification;
        }),
      );
      await fetchWithAuth(
        `http://localhost:5000/api/notifications/${notif.id}/read`,
        { method: "PATCH" },
      );
    } catch (error) {
      console.error("Could not click the notification:", error);
    }
    setIsNotifOpen(false);
  };

    useEffect(() => {
        handleGetNotifs();
        const intervalId = setInterval(handleGetNotifs, 30000);
        return () => clearInterval(intervalId);
    }, []);

    return (
        <div
            style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "12px 24px",
                backgroundColor: "#1e1f22",
                borderBottom: "1px solid #383a40",
                color: "#fff",
            }}
        >
            {/* LEFT SIDE: App Title / Logo */}
            <div>
                <h2 style={{ margin: 0, fontSize: "1.2rem", fontWeight: "bold" }}>
                    TaskFlow
                </h2>
            </div>

            {/* RIGHT SIDE: Actions */}
            <div style={{ display: "flex", gap: "20px", alignItems: "center" }}>
                {/* NOTIFICATION BELL CONTAINER */}
                <div style={{ position: "relative" }}>
                    <button
                        onClick={() => setIsNotifOpen(!isNotifOpen)}
                        style={{
                            background: "transparent",
                            border: "none",
                            cursor: "pointer",
                            fontSize: "1.2rem",
                            padding: "4px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                    >
                        🔔
                        {/* The Red Unread Badge */}
                        {unreadCount > 0 && (
                            <span
                                style={{
                                    position: "absolute",
                                    top: "-4px",
                                    right: "-4px",
                                    backgroundColor: "#ef4444",
                                    color: "white",
                                    fontSize: "0.65rem",
                                    fontWeight: "bold",
                                    padding: "2px 5px",
                                    borderRadius: "10px",
                                }}
                            >
                                {unreadCount}
                            </span>
                        )}
                    </button>

                    {/* NOTIFICATION DROPDOWN MENU */}
                    {isNotifOpen && (
                        <div
                            style={{
                                position: "absolute",
                                top: "100%",
                                right: 0,
                                marginTop: "12px",
                                width: "320px",
                                backgroundColor: "#2b2d31",
                                border: "1px solid #383a40",
                                borderRadius: "8px",
                                boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
                                zIndex: 1000,
                                maxHeight: "400px",
                                overflowY: "auto",
                            }}
                        >
                            <div
                                style={{
                                    padding: "12px 16px",
                                    borderBottom: "1px solid #383a40",
                                }}
                            >
                                <h3 style={{ margin: 0, fontSize: "0.95rem", color: "#fff" }}>
                                    Notifications
                                </h3>
                            </div>

                            <div style={{ display: "flex", flexDirection: "column" }}>
                                {notifications.length === 0 ? (
                                    <div
                                        style={{
                                            padding: "24px",
                                            textAlign: "center",
                                            color: "#888",
                                            fontSize: "0.85rem",
                                        }}
                                    >
                                        <p style={{ margin: 0 }}>You are all caught up!</p>
                                    </div>
                                ) : (
                                    notifications.map((notif) => (
                                        <div
                                            key={notif.id}
                                            onClick={() => handleNotifClick(notif)}
                                            style={{
                                                padding: "12px 16px",
                                                borderBottom: "1px solid #383a40",
                                                cursor: "pointer",
                                                // Highlight unread notifications with a subtle background
                                                backgroundColor: notif.isRead
                                                    ? "transparent"
                                                    : "rgba(88, 101, 242, 0.1)",
                                            }}
                                        >
                                            <p
                                                style={{
                                                    margin: "0 0 4px 0",
                                                    fontSize: "0.85rem",
                                                    color: "#ddd",
                                                }}
                                            >
                                                <strong style={{ color: "#fff" }}>
                                                    {notif.actor?.name || "Someone"}
                                                </strong>{" "}
                                                {(() => {
                                                    switch (notif.type) {
                                                        case "COMMENT_ADDED":
                                                            return "commented on";
                                                        case "MENTION":
                                                            return "mentioned you in";
                                                        case "TASK_ASSIGNED":
                                                            return "assigned you to";
                                                        case "STATUS_CHANGED":
                                                            return "changed the status of";
                                                        default:
                                                            return "interacted with";
                                                    }
                                                })()}{" "}
                                                <strong style={{ color: "#fff" }}>
                                                    {notif.issue?.title || "a task"}
                                                </strong>
                                            </p>

                                            <span
                                                style={{
                                                    fontSize: "0.7rem",
                                                    // Make the date text brighter if it's unread
                                                    color: notif.isRead ? "#888" : "#6366f1",
                                                }}
                                            >
                                                {new Date(notif.createdAt).toLocaleDateString()}
                                            </span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>

        {/* User Profile Menu */}
        <div style={{ position: "relative" }}>
          <button
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "50%",
              backgroundColor: "#5865f2",
              border: "none",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              fontSize: "0.85rem",
              fontWeight: "bold",
              color: "white",
              cursor: "pointer",
            }}
          >
            👤
          </button>

          {isProfileOpen && (
            <div
              style={{
                position: "absolute",
                top: "100%",
                right: 0,
                marginTop: "12px",
                width: "200px",
                backgroundColor: "#2b2d31",
                border: "1px solid #383a40",
                borderRadius: "8px",
                boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
                zIndex: 1000,
              }}
            >
              <button
                onClick={() => {
                  navigate("/profile");
                  setIsProfileOpen(false);
                }}
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  backgroundColor: "transparent",
                  border: "none",
                  borderBottom: "1px solid #383a40",
                  color: "#e3e5e8",
                  cursor: "pointer",
                  textAlign: "left",
                  fontSize: "0.9rem",
                }}
              >
                View Profile
              </button>
              <button
                onClick={() => {
                  navigate("/dashboard");
                  setIsProfileOpen(false);
                }}
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  backgroundColor: "transparent",
                  border: "none",
                  color: "#e3e5e8",
                  cursor: "pointer",
                  textAlign: "left",
                  fontSize: "0.9rem",
                }}
              >
                Dashboard
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
