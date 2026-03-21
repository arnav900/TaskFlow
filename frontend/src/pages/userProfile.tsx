import React, { useEffect, useState, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { fetchWithAuth } from "../utils/fetchWithAuth";
import { AuthContext } from "../context/authContext";

type UserProfile = {
  id: number;
  name: string;
  username: string;
  email: string;
  avatarUrl: string | null;
};

export const UserProfile: React.FC = () => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  const navigate = useNavigate();
  const auth = useContext(AuthContext);

  const syncFormFromUser = (user: UserProfile) => {
    setName(user.name || "");
    setUsername(user.username || "");
    setEmail(user.email || "");
    setAvatarUrl(user.avatarUrl || "");
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const res = await fetchWithAuth("http://localhost:5000/api/users/me");

        if (!res.ok) {
          const errorData = await res.json();
          throw new Error(errorData.message || "Failed to load profile");
        }

        const jsonRes = await res.json();
        const user: UserProfile = jsonRes.user;
        setProfile(user);
        syncFormFromUser(user);
        setErrorMessage("");
        
      } catch (error) {
        if (error instanceof Error) {
          setErrorMessage(error.message);
        } else {
          setErrorMessage("Failed to load profile");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2000000) {
      setErrorMessage("Image is too large! Please choose a file under 2MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      setLoading(true);
      const res = await fetchWithAuth("http://localhost:5000/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          username,
          email,
          avatarUrl: avatarUrl.trim() ? avatarUrl : null,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to update profile");
      }

      const jsonRes = await res.json();
      const updatedUser: UserProfile = jsonRes.user;
      setProfile(updatedUser);
      syncFormFromUser(updatedUser);
      setIsEditing(false);
      setErrorMessage("");
      setSuccessMessage("Profile updated successfully");
      window.location.reload();
      

      if (auth && auth.user) {
        auth.dispatch({
          type: "login",
          payload: {
            id: String(updatedUser.id),
            name: updatedUser.name,
            email: updatedUser.email,
            avatarUrl: updatedUser.avatarUrl,
          },
        });
      }

      setTimeout(() => setSuccessMessage(""), 2500);
    } catch (error) {
      if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Failed to update profile");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      const res = await fetchWithAuth("http://localhost:5000/api/auth/logout", {
        method: "POST",
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to log out");
      }

      if (auth) {
        auth.dispatch({ type: "logout" });
      }
      navigate("/login");
    } catch (error) {
      if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Failed to log out");
      }
    }
  };

  if (loading && !profile) {
    return (
      <div
        style={{
          minHeight: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#aaa",
        }}
      >
        Loading profile...
      </div>
    );
  }

  return (
    <div
      style={{
        maxWidth: "700px",
        margin: "0 auto",
        padding: "32px 20px",
        color: "#e3e5e8",
      }}
    >
      <h1 style={{ margin: "0 0 20px 0", fontSize: "1.8rem", color: "#fff" }}>
        My Profile
      </h1>

      {errorMessage && (
        <div
          style={{
            backgroundColor: "#3a1c1c",
            border: "1px solid #cc4444",
            color: "#ffaaaa",
            padding: "10px 14px",
            borderRadius: "6px",
            marginBottom: "14px",
          }}
        >
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div
          style={{
            backgroundColor: "#193125",
            border: "1px solid #2c8a5a",
            color: "#95e3bd",
            padding: "10px 14px",
            borderRadius: "6px",
            marginBottom: "14px",
          }}
        >
          {successMessage}
        </div>
      )}

      <div
        style={{
          backgroundColor: "#1e1f22",
          border: "1px solid #383a40",
          borderRadius: "10px",
          padding: "20px",
        }}
      >
        <div
          style={{
            display: "flex",
            gap: "14px",
            alignItems: "center",
            marginBottom: "18px",
          }}
        >
          <div
            style={{
              width: "64px",
              height: "64px",
              borderRadius: "50%",
              backgroundColor: "#2b2d31",
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid #383a40",
            }}
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="avatar"
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <span style={{ color: "#aaa", fontSize: "1.3rem" }}>U</span>
            )}
          </div>
          <div>
            <div style={{ fontSize: "1rem", fontWeight: 700, color: "#fff" }}>
              {name || profile?.name}
            </div>
            <div style={{ fontSize: "0.85rem", color: "#aaa" }}>
              @{username || profile?.username}
            </div>
          </div>
        </div>

        {isEditing ? (
          <form onSubmit={handleSave} style={{ display: "grid", gap: "12px" }}>
            <label
              style={{
                display: "grid",
                gap: "6px",
                fontSize: "0.85rem",
                color: "#b8bcc4",
              }}
            >
              Name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "1px solid #383a40",
                  backgroundColor: "#111216",
                  color: "#fff",
                }}
              />
            </label>

            <label
              style={{
                display: "grid",
                gap: "6px",
                fontSize: "0.85rem",
                color: "#b8bcc4",
              }}
            >
              Username
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "1px solid #383a40",
                  backgroundColor: "#111216",
                  color: "#fff",
                }}
              />
            </label>

            <label
              style={{
                display: "grid",
                gap: "6px",
                fontSize: "0.85rem",
                color: "#b8bcc4",
              }}
            >
              Email
              <input
                type="email"
                value={email}
                readOnly
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "1px solid #383a40",
                  backgroundColor: "#111216",
                  color: "#fff",
                }}
              />
            </label>

            <div style={{ display: "grid", gap: "6px", fontSize: "0.85rem", color: "#b8bcc4" }}>
              Profile Picture
              <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    padding: "10px 14px",
                    borderRadius: "6px",
                    border: "1px solid #383a40",
                    backgroundColor: "#2b2d31",
                    color: "#fff",
                    cursor: "pointer",
                  }}
                >
                  Upload Image
                </button>
                <span style={{ fontSize: "0.8rem", color: "#aaa" }}>
                  {avatarUrl && avatarUrl.startsWith("data:image")
                    ? "New image selected"
                    : (avatarUrl ? "Current image loaded" : "No image selected")}
                </span>
              </div>
              <input
                type="file"
                accept="image/png, image/jpeg, image/jpg, image/webp"
                hidden
                ref={fileInputRef}
                onChange={handleFileChange}
              />
            </div>

            <div style={{ display: "flex", gap: "10px", marginTop: "8px" }}>
              <button
                type="submit"
                disabled={loading}
                style={{
                  border: "none",
                  borderRadius: "6px",
                  backgroundColor: "#5865f2",
                  color: "#fff",
                  padding: "10px 14px",
                  cursor: "pointer",
                }}
              >
                {loading ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (profile) syncFormFromUser(profile);
                  setIsEditing(false);
                  setErrorMessage("");
                }}
                style={{
                  border: "1px solid #383a40",
                  borderRadius: "6px",
                  backgroundColor: "transparent",
                  color: "#ccc",
                  padding: "10px 14px",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div style={{ display: "grid", gap: "12px" }}>
            <div>
              <div style={{ fontSize: "0.8rem", color: "#9aa0aa" }}>Name</div>
              <div style={{ color: "#fff" }}>{profile?.name}</div>
            </div>
            <div>
              <div style={{ fontSize: "0.8rem", color: "#9aa0aa" }}>
                Username
              </div>
              <div style={{ color: "#fff" }}>@{profile?.username}</div>
            </div>
            <div>
              <div style={{ fontSize: "0.8rem", color: "#9aa0aa" }}>Email</div>
              <div style={{ color: "#fff" }}>{profile?.email}</div>
            </div>

            <div style={{ display: "flex", gap: "10px", marginTop: "6px" }}>
              <button
                onClick={() => setIsEditing(true)}
                style={{
                  border: "none",
                  borderRadius: "6px",
                  backgroundColor: "#5865f2",
                  color: "#fff",
                  padding: "10px 14px",
                  cursor: "pointer",
                }}
              >
                Edit Profile
              </button>

              <button
                onClick={handleLogout}
                style={{
                  border: "none",
                  borderRadius: "6px",
                  backgroundColor: "#dc2626",
                  color: "#fff",
                  padding: "10px 14px",
                  cursor: "pointer",
                }}
              >
                Logout
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
