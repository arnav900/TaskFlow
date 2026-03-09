import { useState } from "react";

export const Login= () => {
    const [email, setEmail] = useState<string>("");
    const [password, setPassword] = useState<string>("");

    const handleLogin = (e: React.FormEvent<HTMLFormElement>)=>{
        e.preventDefault();
        console.log({email,password});
    };

    return (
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
  );
}
