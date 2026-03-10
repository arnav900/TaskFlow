import { useContext } from "react";
import { AuthContext } from "../context/authContext";
import { useNavigate } from "react-router-dom";


export const Dashboard = () => {
    const auth = useContext(AuthContext);
    const navigate = useNavigate();
    if (!auth) return <div>Loading...</div>;
    const handleLogout = ()=>{
        auth.dispatch({type: "logout"});
        navigate("/login");
    }

    return (
    <button onClick={handleLogout}>Logout</button>
  );
}