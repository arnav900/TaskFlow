import { useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { fetchWithAuth } from "../utils/fetchWithAuth";
import { useNavigate } from "react-router-dom";
import styles from "../styles/projectWorkspace.module.css";

interface SearchResultUser {
  id: number;
  name: string;
  email: string;
}

type ProjectRole = "MEMBER" | "ADMIN" | "VIEWER";

interface BoardSummary {
  id: number;
  name: string;
  [key: string]: unknown;
}

interface ProjectData {
  id: number;
  name: string;
  description?: string | null;
  isArchived: boolean;
  boards: BoardSummary[];
  [key: string]: unknown;
}

interface ProjectFetchResponse {
  project: ProjectData;
  role: string;
}

interface ApiError {
  message?: string;
  error?: string;
}

const getErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
};

export const ProjectWorkspace = () => {
  const [userRole, setUserRole] = useState<string>("");
  const { projectId } = useParams();
  const [project, setProject] = useState<ProjectData | null>(null);
  const [userPrompt, setUserPrompt] = useState<string>("");
  const [result, setResult] = useState<SearchResultUser[]>([]);
  const [selectedUser, setSelectedUser] = useState<number | null>(null);
  const [userPermission, setUserPermission] = useState<ProjectRole>("MEMBER");
  const [addUserMessage, setAddUserMessage] = useState<string>("");
  const [boards, setBoards] = useState<BoardSummary[]>([]);
  const [newBoardName, setNewBoardName] = useState<string>("");
  const navigate = useNavigate();

  const handleArchiveProject = async () => {
    try {
      const res = await fetchWithAuth(
        `http://localhost:5000/api/projects/${projectId}/archive`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
        },
      );

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to archive project");
      }
      alert("Project archived successfully!");
      navigate("/dashboard");
    } catch (error: unknown) {
      console.error("Archive error:", error);
      alert(
        getErrorMessage(error, "Connection error: failed to archive project"),
      );
    }
  };

  const handleUnarchiveProject = async () => {
    try {
      const res = await fetchWithAuth(
        `http://localhost:5000/api/projects/${projectId}/unarchive`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
        },
      );

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to unarchive project");
      }
      alert("Project unarchived successfully!");
      navigate("/dashboard");
    } catch (error: unknown) {
      console.error("Unarchive error:", error);
      alert(
        getErrorMessage(error, "Connection error: failed to unarchive project"),
      );
    }
  };

  const handleAddBoard = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;
    const res = await fetchWithAuth(
      `http://localhost:5000/api/projects/${projectId}/boards`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newBoardName,
          projectId: projectId,
        }),
      },
    );

    const newBoard = (await res.json()) as BoardSummary & ApiError;

    if (!res.ok) throw new Error(newBoard.message || "Failed to create board");

    setBoards([...boards, newBoard]);

    setNewBoardName("");
  };

  const handleSearchUsers = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAddUserMessage("");
    if (!userPrompt.trim()) return;
    try {
      const response = await fetchWithAuth(
        `http://localhost:5000/api/projects/${projectId}/search?q=${userPrompt}`,
      );
      const jsonRes = (await response.json()) as SearchResultUser[] & ApiError;
      if (response.ok) {
        setResult(jsonRes as SearchResultUser[]);
      } else {
        setAddUserMessage(jsonRes.message || "Search failed.");
      }
    } catch {
      setAddUserMessage("Error occurred while searching.");
    }
  };

  const handleAddUser = async () => {
    if (!selectedUser) {
      setAddUserMessage("You need to select a user first");
      return;
    }
    try {
      const data = {
        memberId: selectedUser,
        role: userPermission,
      };
      const response = await fetchWithAuth(
        `http://localhost:5000/api/projects/${projectId}/members`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
        },
      );
      const jsonRes = (await response.json()) as ApiError;
      if (response.ok) {
        setAddUserMessage(jsonRes.message || "User added successfully.");
        setSelectedUser(null);
        setResult([]);
        setUserPrompt("");
      } else
        setAddUserMessage(
          jsonRes.error || jsonRes.message || "Failed to add the user",
        );
    } catch (error) {
      if (error instanceof Error) {
        setAddUserMessage(error.message);
      } else {
        setAddUserMessage("An unexpected error occurred");
      }
    }
  };

  useEffect(() => {
    const fetchProject = async () => {
      const response = await fetchWithAuth(
        `http://localhost:5000/api/projects/${projectId}/`,
      );
      const jsonRes = (await response.json()) as ProjectFetchResponse;
      setProject(jsonRes.project);
      setBoards(jsonRes.project.boards || []);
      setUserRole(jsonRes.role);
    };
    fetchProject();
  }, [projectId]);

  if (!project) return <div>Loading workspace...</div>;

  const isEditor = userRole !== "VIEWER" && userRole !== "MEMBER";

  return (
    <div className={styles.page}>
      {/* ── Project header ── */}
      <div
        className={styles.header}
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: "24px",
        }}
      >
        <div>
          <h1 className={styles.projectName}>{project.name}</h1>
          {project.description && (
            <p className={styles.projectDesc}>{project.description}</p>
          )}
        </div>

        {/* ── ARCHIVE / UNARCHIVE BUTTONS (Admin Only) ── */}
        {userRole === "ADMIN" &&
          (project.isArchived ? (
            <button
              onClick={handleUnarchiveProject}
              style={{
                backgroundColor: "transparent",
                color: "#22c55e",
                border: "1px solid rgba(34, 197, 94, 0.5)",
                padding: "8px 16px",
                borderRadius: "6px",
                cursor: "pointer",
                fontWeight: "bold",
                transition: "all 0.2s",
                marginTop: "16px",
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.backgroundColor =
                  "rgba(34, 197, 94, 0.1)";
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.backgroundColor = "transparent";
              }}
            >
              ⟲ Restore Project
            </button>
          ) : (
            <button
              onClick={handleArchiveProject}
              style={{
                backgroundColor: "transparent",
                color: "#f23f42",
                border: "1px solid rgba(242, 63, 66, 0.5)",
                padding: "8px 16px",
                borderRadius: "6px",
                cursor: "pointer",
                fontWeight: "bold",
                transition: "all 0.2s",
                marginTop: "16px",
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.backgroundColor =
                  "rgba(242, 63, 66, 0.1)";
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.backgroundColor = "transparent";
              }}
            >
              Archive Project
            </button>
          ))}
      </div>
      {/* ── Boards section ── */}
      <section className={styles.section}>
        <div className={styles.sectionTop}>
          <h2 className={styles.sectionTitle}>Boards</h2>
          {isEditor && (
            <form onSubmit={handleAddBoard} className={styles.addBoardForm}>
              <input
                className={styles.input}
                type="text"
                placeholder="New board name..."
                value={newBoardName}
                onChange={(e) => setNewBoardName(e.target.value)}
              />
              <button className={styles.btnPrimary} type="submit">
                + Add board
              </button>
            </form>
          )}
        </div>

        {boards.length === 0 ? (
          <p className={styles.empty}>No boards yet.</p>
        ) : (
          <div className={styles.boardGrid}>
            {boards.map((board: BoardSummary) => (
              <div
                key={board.id}
                className={styles.boardCard}
                onClick={() =>
                  navigate(`/project/${projectId}/board/${board.id}`)
                }
              >
                <h3 className={styles.boardName}>{board.name}</h3>
                <span className={styles.boardHint}>View tasks →</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── Invite members (admins only) ── */}
      {isEditor && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Invite members</h2>

          <form onSubmit={handleSearchUsers} className={styles.searchForm}>
            <input
              className={styles.input}
              type="text"
              placeholder="Search by name..."
              value={userPrompt}
              onChange={(e) => setUserPrompt(e.target.value)}
            />
            <button className={styles.btnPrimary} type="submit">
              Search
            </button>
          </form>

          {result.length > 0 && (
            <div className={styles.searchResults}>
              <p className={styles.resultsLabel}>Select a user to invite:</p>
              {result.map((user) => (
                <label key={user.id} className={styles.userRow}>
                  <input
                    type="radio"
                    name="selectedUser"
                    value={user.id}
                    checked={selectedUser === user.id}
                    onChange={() => setSelectedUser(user.id)}
                    className={styles.radio}
                  />
                  <span className={styles.userName}>{user.name}</span>
                  <span className={styles.userEmail}>{user.email}</span>
                </label>
              ))}
            </div>
          )}

          {selectedUser && (
            <div className={styles.addUserRow}>
              <select
                className={styles.select}
                value={userPermission}
                onChange={(e) =>
                  setUserPermission(e.target.value as ProjectRole)
                }
              >
                <option value="MEMBER">Member</option>
                <option value="ADMIN">Admin</option>
                <option value="VIEWER">Viewer</option>
              </select>
              <button className={styles.btnPrimary} onClick={handleAddUser}>
                Add to project
              </button>
            </div>
          )}

          {addUserMessage && (
            <p
              className={`${styles.message} ${addUserMessage.toLowerCase().includes("success") ? styles.success : styles.error}`}
            >
              {addUserMessage}
            </p>
          )}
        </section>
      )}
    </div>
  );
};
