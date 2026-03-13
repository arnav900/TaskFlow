import { useParams } from "react-router-dom"
import { useState,useEffect } from "react";
import { fetchWithAuth } from "../utils/fetchWithAuth";
import { useNavigate } from "react-router-dom";

interface SearchResultUser {
    id: number;
    name: string;
    email: string;
}

export const ProjectWorkspace = () => {
    const { projectId } = useParams();
    const [project, setProject] = useState<any>(null);
    const [userPrompt, setUserPrompt] = useState<string>("");
    const [result, setResult] = useState<SearchResultUser[]>([]);
    const [selectedUser, setSelectedUser] = useState<number | null>(null);
    const [userPermission, setUserPermission] = useState<"MEMBER" | "ADMIN">("MEMBER");
    const [addUserMessage, setAddUserMessage] = useState<string>("");
    const [boards,setBoards] = useState<any>([]);
    const [newBoardName, setNewBoardName] = useState<string>("");
    const navigate = useNavigate();

    const handleAddBoard = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if(!newBoardName.trim()) return;
        const res = await fetchWithAuth(`http://localhost:5000/api/projects/${projectId}/boards`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
                name: newBoardName, 
                projectId: projectId
            })
        });

        const newBoard = await res.json();

        if (!res.ok) throw new Error(newBoard.message || "Failed to create board");

        setBoards([...boards, newBoard]); 
        
        setNewBoardName("");
    }

    const handleSearchUsers = async (e: React.FormEvent<HTMLFormElement>)=>{
        e.preventDefault();
        setAddUserMessage("");
        if(!userPrompt.trim())return;
        try{
            const response = await fetchWithAuth(`http://localhost:5000/api/projects/${projectId}/search?q=${userPrompt}`);
            const jsonRes = await response.json();
            if(response.ok){
                setResult(jsonRes);
            }
            else {
                setAddUserMessage(jsonRes.message || "Search failed.");
            }
        }
        catch(error){
            setAddUserMessage("Error occurred while searching.");
        }
    }

    const handleAddUser = async ()=>{
        if(!selectedUser){
            setAddUserMessage("You need to select a user first");
            return;}
        try{
            const data = {
                memberId : selectedUser,
                role : userPermission
            }
            const response = await fetchWithAuth(`http://localhost:5000/api/projects/${projectId}/members`,{ method: "POST", headers: {
        "Content-Type": "application/json"},body: JSON.stringify(data) });
            const jsonRes = await response.json();
            if(response.ok){
                setAddUserMessage(jsonRes.message);
                setSelectedUser(null);
                setResult([]);
                setUserPrompt("");
            }
            else setAddUserMessage("Failed to add the user");
        }
        catch(error){
            if (error instanceof Error) {
                setAddUserMessage(error.message); 
            } else {
                setAddUserMessage("An unexpected error occurred");
            }
        }
    }

    useEffect(()=>{
        const fetchProject = async ()=> {
            const response = await fetchWithAuth(`http://localhost:5000/api/projects/${projectId}`);
            const jsonRes = await response.json();
            setProject(jsonRes);
            setBoards(jsonRes.boards || [])
        }
        fetchProject();
    },[])

    if (!project) return <div>Loading workspace...</div>;
    return (
        <div>
            <h1>{project.name}</h1>
            <p>{project.description}</p>

            <div style={{display: "flex",flexDirection: "row",gap: "20px",overflowX: "auto",alignItems: "flex-start",minHeight: "200px" }}>
                <form onSubmit={handleAddBoard} style={{ minWidth: "250px", marginLeft: "20px" }}>
                    <input 
                        type="text" 
                        placeholder="Enter board name..." 
                        value={newBoardName} 
                        onChange={(e) => setNewBoardName(e.target.value)}
                        style={{ padding: "8px", width: "100%", marginBottom: "10px" }}
                    />
                    <button type="submit" style={{ width: "100%", padding: "8px", cursor: "pointer" }}>
                        + Add Board
                    </button>
                </form>
                {boards.length === 0 ? (
                    <p>No boards found.</p>
                ) : (
                    boards.map((board: any) => (
                        <div key={board.id} onClick={() => navigate(`/board/${board.id}`)} style={{ 
                            minWidth: "250px",      
                            backgroundColor: "#222", 
                            border: "1px solid #444",
                            padding: "15px", 
                            borderRadius: "8px", 
                            cursor: "pointer",
                            textAlign: "center"
                        }}>
                            <h3 style={{ margin: "0" }}>{board.name}</h3>
                            <p style={{ fontSize: "0.8rem", color: "#888" }}>View Tasks</p>
                        </div>
                    ))
                )}
            </div>

            <form onSubmit={handleSearchUsers} style={{ marginBottom: "20px" }}>
                <input
                    type="text"
                    placeholder="Search by name..."
                    value={userPrompt}
                    onChange={(e) => setUserPrompt(e.target.value)}
                    style={{ padding: "5px", marginRight: "10px" }}
                />
                <button type="submit">Search Users</button>
            </form>

            {result.length > 0 && (
                <div style={{ marginBottom: "20px", border: "1px solid #ccc", padding: "10px" }}>
                    <h4>Select a user to invite:</h4>
                    {result.map((user) => (
                        <div key={user.id} style={{ marginBottom: "5px" }}>
                            <label style={{ cursor: "pointer" }}>
                                <input
                                    type="radio"
                                    name="selectedUser"
                                    value={user.id}
                                    checked={selectedUser === user.id}
                                    onChange={() => setSelectedUser(user.id)}
                                />
                                {user.name} ({user.email})
                            </label>
                        </div>
                    ))}
                </div>
            )}

            {selectedUser && (
                <div style={{ marginBottom: "20px" }}>
                    <select
                        value={userPermission}
                        onChange={(e) => setUserPermission(e.target.value as "MEMBER" | "ADMIN")}
                        style={{ padding: "5px", marginRight: "10px" }}
                    >
                        <option value="MEMBER">Member</option>
                        <option value="ADMIN">Admin</option>
                        <option value="VIEWER">Viewer</option>
                    </select>
                    
                    {/* We will hook this button up to our final network call next! */}
                    <button onClick={handleAddUser}>
                        Add to Project
                    </button>
                </div>
            )}

            {addUserMessage && (
                <p style={{ color: addUserMessage.toLowerCase().includes("success") ? "green" : "red", fontWeight: "bold" }}>
                    {addUserMessage}
                </p>
            )}
        </div>
    )
}