import { useState, useEffect, useContext } from "react";
import { AuthContext } from "../context/authContext";
import { useNavigate } from "react-router-dom";
import { fetchWithAuth } from "../utils/fetchWithAuth";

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
                const res = await fetchWithAuth('http://localhost:5000/api/projects', {
                    method: "GET",
                    headers: { "Content-Type": "application/json" },
                });
                const jsonRes = await res.json();
                if (!res.ok) {
                    throw new Error(jsonRes.message);
                }
                else {
                    setProjects(jsonRes);
                }
            }
            catch (error) {
                if (error instanceof Error) {
                    setErrorMsg(error.message);
                } else {
                    setErrorMsg("An unexpected error occurred");
                }
            }
        }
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
                    description: newProjectDesc
                })
            });

            const newProject = await res.json();

            if (!res.ok) throw new Error(newProject.message || "Failed to create project");

            setProjects([...projects, newProject]);

            setNewProjectName("");
            setNewProjectDesc("");

        } catch (error) {
            if (error instanceof Error) setErrorMsg(error.message);
        }
    };

    const handleLogout = async () => {
        try {
            await fetchWithAuth("http://localhost:5000/api/auth/logout", {
                method: "POST",
            });
        }
        catch (error) {
        }
        auth.dispatch({ type: "logout" });
        navigate("/login");
    }
    return (
        <>
            <h3>Create a New Project</h3>
            <form onSubmit={handleCreateProject}>
                <input
                    type="text"
                    placeholder="Project Name"
                    required
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    style={{ marginRight: "10px" }}
                />
                <input
                    type="text"
                    placeholder="Description (optional)"
                    value={newProjectDesc}
                    onChange={(e) => setNewProjectDesc(e.target.value)}
                    style={{ marginRight: "10px" }}
                />
                <button type="submit">Create Project</button>
            </form>
            <div style={{ marginTop: "30px" }}>
                <h2>Your Projects</h2>
                {projects.length === 0 ? (
                    <p>No projects found.</p>
                ) : (
                    projects.map((project: any) => (
                        <div onClick={() => navigate(`/project/${project.id}`)} key={project.id} style={{ border: "1px solid gray", padding: "10px", margin: "10px 0", cursor: "pointer" }}>
                            <h3>{project.name}</h3>
                            <p>{project.description}</p>
                        </div>
                    ))
                )}
            </div>
            <button onClick={handleLogout}>Logout</button>
        </>
    );
}