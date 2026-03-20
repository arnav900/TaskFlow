import { use, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import styles from "../styles/auth.module.css";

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
    <div className={styles.container}>
      <div className={styles.card}>
        <h2 className={styles.title}>Create account</h2>
 
        {errorMsg && <div className={styles.error}>{errorMsg}</div>}
 
        <form onSubmit={handleRegister}>
          <div className={styles.field}>
            <label className={styles.label}>Name</label>
            <input
              className={styles.input}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
 
          <div className={styles.field}>
            <label className={styles.label}>Username</label>
            <input
              className={styles.input}
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
 
          <div className={styles.field}>
            <label className={styles.label}>Email</label>
            <input
              className={styles.input}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
 
          <div className={styles.field}>
            <label className={styles.label}>Password</label>
            <input
              className={styles.input}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
 
          <button className={styles.button} type="submit">Sign up</button>
        </form>
 
        <p className={styles.switchText}>
          Already have an account?{" "}
          <Link to="/login" className={styles.switchLink}>Sign in</Link>
        </p>
      </div>
    </div>
  );
};