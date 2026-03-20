import { useState } from "react";
import { useContext } from "react";
import { AuthContext } from "../context/authContext";
import { useNavigate } from "react-router-dom";
import styles from "../styles/auth.module.css";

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
      <div className={styles.container}>
        <div className={styles.card}>
          <h2 className={styles.title}>Sign in</h2>

          {errorMsg && <div className={styles.error}>{errorMsg}</div>}

          <form onSubmit={handleLogin}>
            <div className={styles.field}>
              <label className={styles.label}>Email</label>
              <input className={styles.input} type="email" value={email}
                onChange={(e) => setEmail(e.target.value)} required />
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Password</label>
              <input className={styles.input} type="password" value={password}
                onChange={(e) => setPassword(e.target.value)} required />
            </div>

            <button className={styles.button} type="submit">Login</button>
          </form>
        </div>
      </div>
    );
}