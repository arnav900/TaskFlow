import "./App.css";
import React, { useEffect, useContext } from "react";
import { Login } from "./pages/login";
import { Register } from "./pages/register";
import { Dashboard } from "./pages/dashboard";
import { BrowserRouter, Routes, Route, Outlet } from "react-router-dom";
import { AuthProvider, AuthContext } from "./context/authContext";
import { ProjectWorkspace } from "./pages/projectWorkspace";
import { BoardDetail } from "./pages/boardDetail";
import { Topbar } from "./components/topbar";
import { UserProfile } from "./pages/userProfile";
import { fetchWithAuth } from "./utils/fetchWithAuth"; // Make sure the path is correct!

const AppLayout = () => {
  const auth = useContext(AuthContext);
  useEffect(() => {
    const syncSession = async () => {
      if (!auth?.user) return; 
      try {
        const res = await fetchWithAuth("http://localhost:5000/api/users/me");
        if (res.ok) {
          const { user } = await res.json();
          
          if (user.avatarUrl !== auth.user.avatarUrl) {
            auth.dispatch({
              type: "login",
              payload: {
                id: String(user.id),
                name: user.name,
                email: user.email,
                avatarUrl: user.avatarUrl,
              },
            });
          }
        }
      } catch (error) {
        console.error("Failed to sync user session");
      }
    };

    syncSession();
  }, []);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        width: "100%",
        margin: 0,      
        padding: 0,  
      }}
    >
      <Topbar />
      {/* The Outlet is where your specific pages will be injected and scroll */}
      <div
        style={{ flexGrow: 1, overflowY: "auto", backgroundColor: "#0d1117" }}
      >
        <Outlet />
      </div>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* --- PUBLIC ROUTES (No Topbar) --- */}
          <Route path="/" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* --- APP ROUTES (With Topbar & Layout) --- */}
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/project/:projectId" element={<ProjectWorkspace />} />
            <Route
              path="/project/:projectId/board/:boardId"
              element={<BoardDetail />}
            />
            <Route path="/profile" element={<UserProfile />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;