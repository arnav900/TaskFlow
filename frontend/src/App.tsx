import './App.css'
import { Login } from './pages/login'
import { Register } from './pages/register'
import { Dashboard } from './pages/dashboard'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/authContext'
import { ProjectWorkspace } from './pages/projectWorkspace'
import {BoardDetail} from './pages/boardDetail'

function App() {

  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<Dashboard/>} />
          <Route path="/project/:projectId" element={<ProjectWorkspace/>} />
          <Route path="/project/:projectId/board/:boardId" element={<BoardDetail/>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App;
