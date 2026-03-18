import { use, useState } from "react";
import { useNavigate } from "react-router-dom";

export const Register = () => {
    const [name, setName] = useState<string>("");
    const [username, setUsername] = useState<string>("")
    const [email, setEmail] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const [errorMsg, setErrorMsg] = useState<string>("");

    const navigate = useNavigate();

    const handleRegister = async (e: React.FormEvent<HTMLFormElement>)=>{
      e.preventDefault();
      try{
        const res = await fetch('http://localhost:5000/api/auth/register',{
          method: "POST",
          headers: {"Content-Type":"application/json"},
          body: JSON.stringify({name,username,email,password})
        });
        const jsonRes = await res.json();
        if(!res.ok){
          throw new Error(jsonRes.message);
        }
        else{
          navigate("/login");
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
    <form onSubmit={handleRegister}>
      {/* Name Field */}
      <div>
        <label>Name:</label>
        <input 
          type="text" 
          value={name} 
          onChange={(e) => setName(e.target.value)} 
          required 
        />
      </div>

      {/* Username Field */}
      <div>
        <label>Username:</label>
        <input 
          type="text" 
          value={username} 
          onChange={(e) => setUsername(e.target.value)} 
          required 
        />
      </div>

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
      <button type="submit">Sign Up</button>

    </form>
    </>
  );
}