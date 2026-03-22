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
  globalRole?: string;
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
  const [globalRole, setGlobalRole] = useState<string>("");
  const { projectId } = useParams();
  const [project, setProject] = useState<ProjectData | null>(null);
  const [isEditingProject, setIsEditingProject] = useState<boolean>(false);
  const [editProjectName, setEditProjectName] = useState<string>("");
  const [editProjectDescription, setEditProjectDescription] =
    useState<string>("");
  const [editProjectMessage, setEditProjectMessage] = useState<string>("");
  const [isSavingProject, setIsSavingProject] = useState<boolean>(false);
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

  const handleEditProjectStart = () => {
    if (!project) return;
    setEditProjectName(project.name);
    setEditProjectDescription(project.description ?? "");
    setEditProjectMessage("");
    setIsEditingProject(true);
  };

  const handleCancelEditProject = () => {
    setIsEditingProject(false);
    setEditProjectMessage("");
  };

  const handleUpdateProject = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!project) return;

    const trimmedName = editProjectName.trim();
    if (!trimmedName) {
      setEditProjectMessage("Project name is required.");
      return;
    }

    setIsSavingProject(true);
    setEditProjectMessage("");

    try {
      const response = await fetchWithAuth(
        `http://localhost:5000/api/projects/${projectId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: trimmedName,
            description: editProjectDescription.trim(),
          }),
        },
      );

      const jsonRes = (await response.json()) as ProjectData & ApiError;

      if (!response.ok) {
        setEditProjectMessage(
          jsonRes.message || jsonRes.error || "Failed to update project.",
        );
        return;
      }

      setProject((prev) =>
        prev
          ? {
              ...prev,
              name: jsonRes.name ?? trimmedName,
              description: jsonRes.description ?? editProjectDescription.trim(),
            }
          : prev,
      );
      setEditProjectMessage("Project updated successfully.");
      setIsEditingProject(false);
    } catch (error: unknown) {
      setEditProjectMessage(
        getErrorMessage(error, "Connection error: failed to update project"),
      );
    } finally {
      setIsSavingProject(false);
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
      setUserRole(jsonRes.role || "");
      setGlobalRole(jsonRes.globalRole || "");
      setEditProjectName(jsonRes.project.name);
      setEditProjectDescription(jsonRes.project.description ?? "");
    };
    fetchProject();
  }, [projectId]);

  if (!project) return <div>Loading workspace...</div>;

  const isGlobalAdmin = globalRole === "ADMIN";
  const isProjectAdmin = userRole === "ADMIN";
  const canManageProject = isGlobalAdmin || isProjectAdmin;

  return (
    <div className={styles.page}>
      {/* ── Project header ── */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.projectName}>{project.name}</h1>
          {project.description && (
            <p className={styles.projectDesc}>{project.description}</p>
          )}
        </div>

        {canManageProject && (
          <div className={styles.headerActions}>
            <button
              className={styles.btnSecondary}
              onClick={handleEditProjectStart}
            >
              Edit Project
            </button>
            {project.isArchived ? (
              <button
                className={`${styles.btnOutline} ${styles.restoreBtn}`}
                onClick={handleUnarchiveProject}
              >
                Restore Project
              </button>
            ) : (
              <button
                className={`${styles.btnOutline} ${styles.archiveBtn}`}
                onClick={handleArchiveProject}
              >
                Archive Project
              </button>
            )}
          </div>
        )}
      </div>

      {isEditingProject && canManageProject && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Edit project</h2>
          <form
            onSubmit={handleUpdateProject}
            className={styles.editProjectForm}
          >
            <input
              className={styles.input}
              type="text"
              placeholder="Project name"
              value={editProjectName}
              onChange={(e) => setEditProjectName(e.target.value)}
            />
            <textarea
              className={styles.textarea}
              placeholder="Project description"
              value={editProjectDescription}
              onChange={(e) => setEditProjectDescription(e.target.value)}
              rows={4}
            />
            <div className={styles.editProjectActions}>
              <button
                className={styles.btnPrimary}
                type="submit"
                disabled={isSavingProject}
              >
                {isSavingProject ? "Saving..." : "Save changes"}
              </button>
              <button
                type="button"
                className={styles.btnGhost}
                onClick={handleCancelEditProject}
                disabled={isSavingProject}
              >
                Cancel
              </button>
            </div>
            {editProjectMessage && (
              <p
                className={`${styles.message} ${editProjectMessage.toLowerCase().includes("success") ? styles.success : styles.error}`}
              >
                {editProjectMessage}
              </p>
            )}
          </form>
        </section>
      )}
      {/* ── Boards section ── */}
      <section className={styles.section}>
        <div className={styles.sectionTop}>
          <h2 className={styles.sectionTitle}>Boards</h2>
          {canManageProject && (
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
      {canManageProject && (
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
