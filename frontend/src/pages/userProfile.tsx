import React, { useEffect, useState, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { fetchWithAuth } from "../utils/fetchWithAuth";
import { AuthContext } from "../context/authContext";
import styles from "../styles/userProfile.module.css";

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
    return <div className={styles.loading}>Loading profile...</div>;
  }

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>My Profile</h1>

      {errorMessage && (
        <div className={styles.errorMessage}>{errorMessage}</div>
      )}

      {successMessage && (
        <div className={styles.successMessage}>{successMessage}</div>
      )}

      <div className={styles.card}>
        <div className={styles.headerRow}>
          <div className={styles.avatarContainer}>
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="avatar"
                className={styles.avatarImage}
              />
            ) : (
              <span className={styles.avatarFallback}>U</span>
            )}
          </div>
          <div>
            <div className={styles.namePreview}>{name || profile?.name}</div>
            <div className={styles.usernamePreview}>
              @{username || profile?.username}
            </div>
          </div>
        </div>

        {isEditing ? (
          <form onSubmit={handleSave} className={styles.formGrid}>
            <label className={styles.fieldLabel}>
              Name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={styles.input}
              />
            </label>

            <label className={styles.fieldLabel}>
              Username
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={styles.input}
              />
            </label>

            <label className={styles.fieldLabel}>
              Email
              <input
                type="email"
                value={email}
                readOnly
                onChange={(e) => setEmail(e.target.value)}
                className={styles.input}
              />
            </label>

            <div className={styles.fieldLabel}>
              Profile Picture
              <div className={styles.uploadRow}>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={styles.uploadButton}
                >
                  Upload Image
                </button>
                <span className={styles.uploadHint}>
                  {avatarUrl && avatarUrl.startsWith("data:image")
                    ? "New image selected"
                    : avatarUrl
                      ? "Current image loaded"
                      : "No image selected"}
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

            <div className={styles.actionsRow}>
              <button
                type="submit"
                disabled={loading}
                className={styles.primaryButton}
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
                className={styles.secondaryButton}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className={styles.viewGrid}>
            <div>
              <div className={styles.detailLabel}>Name</div>
              <div className={styles.detailValue}>{profile?.name}</div>
            </div>
            <div>
              <div className={styles.detailLabel}>Username</div>
              <div className={styles.detailValue}>@{profile?.username}</div>
            </div>
            <div>
              <div className={styles.detailLabel}>Email</div>
              <div className={styles.detailValue}>{profile?.email}</div>
            </div>

            <div className={styles.actionsRowView}>
              <button
                onClick={() => setIsEditing(true)}
                className={styles.primaryButton}
              >
                Edit Profile
              </button>

              <button onClick={handleLogout} className={styles.dangerButton}>
                Logout
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
