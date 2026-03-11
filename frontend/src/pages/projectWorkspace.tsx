import { useParams } from "react-router-dom"
export const ProjectWorkspace = () => {
    const { projectId } = useParams();
    return (
        <h1> Welcome to Project Id: {projectId}</h1>
    )
}