import { useState } from "react";
import { useContext } from "react";
import { AuthContext } from "../context/authContext";
import { useNavigate } from "react-router-dom";

export const Login= () => {
    const [email, setEmail] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const [errorMsg, setErrorMsg] = useState<string>("");

    const auth = useContext(AuthContext);
    const navigate = useNavigate();
    if (!auth) return <div>Loading...</div>;

    const handleLogin = async (e: React.FormEvent<HTMLFormElement>)=>{
      e.preventDefault();
      try{
        const res = await fetch('http://localhost:5000/api/auth/login',{
          method: "POST",
          headers: {"Content-Type":"application/json"},
          body: JSON.stringify({email,password}),
          credentials: "include"
        });
        const jsonRes = await res.json();
        if(!res.ok){
          throw new Error(jsonRes.message);
        }
        else{
          auth.dispatch({
            type : "login",payload : jsonRes.user
          });
          navigate("/dashboard");
        }
      }
      catch(error){
        if (error instanceof Error) {
          setErrorMsg(error.message); 
        } else {
          setErrorMsg("An unexpected error occurred");
        }
      }
    };

    return (
    <>
    {errorMsg && <div style={{ color: "red" }}>{errorMsg}</div>}
    <form onSubmit={handleLogin}>
      {/* Email Field */}
      <div>
        <label>Email:</label>
        <input 
          type="email" 
          value={email} 
          onChange={(e) => setEmail(e.target.value)} 
          required 
        />
      </div>

      {/* Password Field */}
      <div>
        <label>Password:</label>
        <input 
          type="password" 
          value={password}  
          onChange={(e) => setPassword(e.target.value)}
          required 
        />
      </div>

      {/* Submit Button */}
      <button type="submit">Login</button>

    </form>
    </>
  );
}
