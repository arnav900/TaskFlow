import { useState, useEffect, useContext } from "react";
import { AuthContext } from "../context/authContext";
import { useNavigate } from "react-router-dom";
import { fetchWithAuth } from "../utils/fetchWithAuth";
import styles from "../styles/dashboard.module.css";

export const Dashboard = () => {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();
  const [projects, setProjects] = useState<any[]>([]);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectDesc, setNewProjectDesc] = useState("");
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const res = await fetchWithAuth("http://localhost:5000/api/projects", {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });
        const jsonRes = await res.json();
        if (!res.ok) {
          throw new Error(jsonRes.message);
        } else {
          setProjects(jsonRes);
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

      const newProject = await res.json();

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
          <h2 className={styles.pageTitle}>Your projects</h2>
          {projects.length === 0 ? (
            <p className={styles.empty}>No projects yet — create one above.</p>
          ) : (
            <div className={styles.projectGrid}>
              {projects.map((project: any) => (
                <div
                  key={project.id}
                  className={styles.projectCard}
                  onClick={() => navigate(`/project/${project.id}`)}
                >
                  <h3 className={styles.projectName}>{project.name}</h3>
                  {project.description && (
                    <p className={styles.projectDesc}>{project.description}</p>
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
