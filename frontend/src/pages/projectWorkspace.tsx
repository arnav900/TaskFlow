import { useParams } from "react-router-dom"
import { useState,useEffect } from "react";
import { fetchWithAuth } from "../utils/fetchWithAuth";

export const ProjectWorkspace = () => {
    const { projectId } = useParams();
    const [project, setProject] = useState<any>(null);

    useEffect(()=>{
        const fetchProject = async ()=> {
            const response = await fetchWithAuth(`http://localhost:5000/api/projects/${projectId}`);
            const jsonRes = await response.json();
            setProject(jsonRes);
        }
        fetchProject();
    },[])

    if (!project) return <div>Loading workspace...</div>;
    return (
        <div>
            <h1>{project.name}</h1>
            <p>{project.description}</p>
        </div>
    )
}