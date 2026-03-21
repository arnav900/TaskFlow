import { useState, useEffect, useContext } from "react";
import { AuthContext } from "../context/authContext";
import { useNavigate } from "react-router-dom";
import { fetchWithAuth } from "../utils/fetchWithAuth";
import styles from "../styles/dashboard.module.css";

interface ProjectMembership {
  projectRole: string;
}

interface ProjectItem {
  id: number;
  name: string;
  description?: string | null;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  memberships?: ProjectMembership[];
  [key: string]: unknown;
}

interface ApiError {
  message?: string;
}

export const Dashboard = () => {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectDesc, setNewProjectDesc] = useState("");
  const [activeTab, setActiveTab] = useState<"active" | "archived">("active");
  const activeProjects = projects.filter((p: ProjectItem) => !p.isArchived);
  const archivedProjects = projects.filter((p: ProjectItem) => p.isArchived);
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const res = await fetchWithAuth("http://localhost:5000/api/projects", {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });
        const jsonRes = (await res.json()) as ProjectItem[] & ApiError;
        if (!res.ok) {
          throw new Error(jsonRes.message);
        } else {
          console.log(jsonRes[0]); 
          setProjects(jsonRes as ProjectItem[]);
        }
      } catch (error) {
        if (error instanceof Error) {
          setErrorMsg(error.message);
        } else {
          setErrorMsg("An unexpected error occurred");
        }
      }
    };
    fetchProjects();
  }, []);
  if (!auth) return <div>Loading...</div>;

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    try {
      const res = await fetchWithAuth("http://localhost:5000/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newProjectName,
          description: newProjectDesc,
        }),
      });

      const newProject = (await res.json()) as ProjectItem & ApiError;

      if (!res.ok)
        throw new Error(newProject.message || "Failed to create project");

      setProjects([...projects, newProject]);
      setNewProjectName("");
      setNewProjectDesc("");
    } catch (error) {
      if (error instanceof Error) setErrorMsg(error.message);
    }
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.page}>

        {errorMsg && <div className={styles.error}>{errorMsg}</div>}

        {/* ── Create project ── */}
        <section className={styles.createSection}>
          <h3 className={styles.sectionTitle}>Create a new project</h3>
          <form onSubmit={handleCreateProject} className={styles.createForm}>
            <input
              className={styles.input}
              type="text"
              placeholder="Project name"
              required
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
            />
            <input
              className={styles.input}
              type="text"
              placeholder="Description (optional)"
              value={newProjectDesc}
              onChange={(e) => setNewProjectDesc(e.target.value)}
            />
            <button className={styles.createBtn} type="submit">
              + Create
            </button>
          </form>
        </section>

        {/* ── Projects list ── */}
        <section className={styles.projectsSection}>
          {/* Header Row with Title and Tabs */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
            <h2 className={styles.pageTitle} style={{ margin: 0 }}>Your projects</h2>

            {/* Tab Buttons */}
            <div style={{ display: "flex", gap: "16px" }}>
              <button
                onClick={() => setActiveTab("active")}
                style={{
                  background: "transparent", border: "none", cursor: "pointer", fontSize: "0.95rem",
                  fontWeight: activeTab === "active" ? "bold" : "normal",
                  color: activeTab === "active" ? "#6366f1" : "#888",
                  borderBottom: activeTab === "active" ? "2px solid #6366f1" : "2px solid transparent",
                  paddingBottom: "4px", transition: "all 0.2s"
                }}
              >
                Active
              </button>
              <button
                onClick={() => setActiveTab("archived")}
                style={{
                  background: "transparent", border: "none", cursor: "pointer", fontSize: "0.95rem",
                  fontWeight: activeTab === "archived" ? "bold" : "normal",
                  color: activeTab === "archived" ? "#f23f42" : "#888",
                  borderBottom: activeTab === "archived" ? "2px solid #f23f42" : "2px solid transparent",
                  paddingBottom: "4px", transition: "all 0.2s"
                }}
              >
                Archived
              </button>
            </div>
          </div>

          {/* Empty States */}
          {activeTab === "active" && activeProjects.length === 0 && (
            <p className={styles.empty}>No active projects yet — create one above.</p>
          )}
          {activeTab === "archived" && archivedProjects.length === 0 && (
            <p className={styles.empty}>No archived projects found.</p>
          )}

          {/* Project Grid */}
          {((activeTab === "active" && activeProjects.length > 0) || (activeTab === "archived" && archivedProjects.length > 0)) && (
            <div className={styles.projectGrid}>

              {(activeTab === "active" ? activeProjects : archivedProjects).map((project: ProjectItem) => (
                <div
                  key={project.id}
                  className={styles.projectCard}
                  onClick={() => navigate(`/project/${project.id}`)}
                  /* Dim the card slightly if it is archived */
                  style={{ opacity: activeTab === "archived" ? 0.7 : 1 }}
                >
                  <h3 className={styles.projectName}>{project.name}</h3>
                  {project.memberships?.[0]?.projectRole && (
                    <span className={`${styles.roleBadge} ${styles[`role_${project.memberships[0].projectRole.toLowerCase()}`]}`}>
                      {project.memberships[0].projectRole}
                    </span>
                  )}
                  {project.description && (
                    <p className={styles.projectDesc}>{project.description}</p>
                  )}

                  <div className={styles.timestamps}>
                    <span>Created {new Date(project.createdAt).toLocaleDateString()}</span>
                    <span>Updated {new Date(project.updatedAt).toLocaleDateString()}</span>
                  </div>

                  {activeTab === "archived" && (
                    <span style={{
                      display: "inline-block", marginTop: "12px", fontSize: "0.75rem",
                      color: "#f23f42", fontWeight: "bold", padding: "2px 6px",
                      backgroundColor: "rgba(242, 63, 66, 0.1)", borderRadius: "4px"
                    }}>
                      Archived
                    </span>
                  )}
                </div>
              ))}

            </div>
          )}
        </section>
      </div>
    </div>
  );
};
