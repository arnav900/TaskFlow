import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { fetchWithAuth } from "../utils/fetchWithAuth";
import styles from "../styles/topbar.module.css";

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
  const [myAvatar, setMyAvatar] = useState<string | null>(null);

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

  useEffect(() => {
    const fetchMyAvatar = async () => {
      try {
        const res = await fetchWithAuth("http://localhost:5000/api/users/me");
        if (res.ok) {
          const jsonRes = await res.json();
          setMyAvatar(jsonRes.user?.avatarUrl || null);
        }
      } catch (error) {
        console.error("Failed to load avatar", error);
      }
    };
    
    fetchMyAvatar();
  }, []); 

  const notifLabel = (type: string) => {
    switch (type) {
      case "COMMENT_ADDED":  return "commented on";
      case "MENTION":        return "mentioned you in";
      case "TASK_ASSIGNED":  return "assigned you to";
      case "STATUS_CHANGED": return "changed the status of";
      case "COMMENT_REPLY": return "replied to you in"
      default:               return "interacted with";
    }
  };

  return (
    <nav className={styles.topbar}>
      {/* Logo */}
      <h2 className={styles.logo} onClick={() => navigate("/dashboard")}>
        TaskFlow
      </h2>
 
      {/* Right actions */}
      <div className={styles.actions}>
 
        {/* Notification bell */}
        <div className={styles.dropdownWrap}>
          <button className={styles.iconBtn} onClick={() => { setIsNotifOpen(!isNotifOpen); setIsProfileOpen(false); }}>
            🔔
            {unreadCount > 0 && (
              <span className={styles.badge}>{unreadCount}</span>
            )}
          </button>
 
          {isNotifOpen && (
            <div className={styles.dropdown}>
              <div className={styles.dropdownHeader}>Notifications</div>
              {notifications.length === 0 ? (
                <p className={styles.emptyNotif}>You're all caught up!</p>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`${styles.notifItem} ${!notif.isRead ? styles.notifUnread : ""}`}
                    onClick={() => handleNotifClick(notif)}
                  >
                    <p className={styles.notifText}>
                      <span className={styles.notifActor}>{notif.actor?.name || "Someone"}</span>
                      {" "}{notifLabel(notif.type)}{" "}
                      <span className={styles.notifActor}>{notif.issue?.title || "a task"}</span>
                    </p>
                    <span className={`${styles.notifDate} ${!notif.isRead ? styles.notifDateUnread : ""}`}>
                      {new Date(notif.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
 
        {/* Profile menu */}
        <div className={styles.dropdownWrap}>
          <button 
            className={styles.avatarBtn} 
            onClick={() => { setIsProfileOpen(!isProfileOpen); setIsNotifOpen(false); }}
            style={{ 
              padding: 0, overflow: "hidden", display: "flex", 
              alignItems: "center", justifyContent: "center",
              borderRadius: "50%", width: "32px", height: "32px"
            }}
          >
            {myAvatar ? (
              <img 
                src={myAvatar} 
                alt="Profile" 
                style={{ width: "100%", height: "100%", objectFit: "cover" }} 
              />
            ) : (
              "👤"
            )}
          </button>
 
          {isProfileOpen && (
            <div className={styles.dropdown}>
              <button className={styles.dropdownItem} onClick={() => { navigate("/profile"); setIsProfileOpen(false); }}>
                View profile
              </button>
              <button className={styles.dropdownItem} onClick={() => { navigate("/dashboard"); setIsProfileOpen(false); }}>
                Dashboard
              </button>
            </div>
          )}
        </div>
 
      </div>
    </nav>
  );
};