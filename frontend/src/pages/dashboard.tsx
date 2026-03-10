import { useState, useEffect, useContext } from "react";
import { AuthContext } from "../context/authContext";
import { useNavigate } from "react-router-dom";

export const Dashboard = () => {
    const auth = useContext(AuthContext);
    const navigate = useNavigate();
    const [projects, setProjects] = useState<any[]>([]); 
    const [errorMsg, setErrorMsg] = useState<string>("");
    useEffect(() => {
        const fetchProjects= async () => {
            try{
                const res = await fetch('http://localhost:5000/api/projects',{
                method: "GET",
                headers: {"Content-Type":"application/json"},
                credentials: "include"
                });
                const jsonRes = await res.json();
                if(!res.ok){
                    throw new Error(jsonRes.message);
                }
                else{
                    console.log(jsonRes);
                }
            }
            catch(error){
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
    const handleLogout = ()=>{
        auth.dispatch({type: "logout"});
        navigate("/login");
    }
    return (
    <button onClick={handleLogout}>Logout</button>
  );
}