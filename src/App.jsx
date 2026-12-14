import { Routes, Route, Navigate } from 'react-router-dom'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import DashboardPage from './pages/DashboardPage'
import CreateDietPage from './pages/CreateDietPage'
import DietLogPage from './pages/DietLogPage'
import ProfilePage from './pages/ProfilePage'
import CoachPage from './pages/CoachPage'
import AdminPage from './pages/AdminPage';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/create-diet" element={<CreateDietPage />} />
      <Route path="/diet-log" element={<DietLogPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/coach" element={<CoachPage />} />
      <Route path="/admin" element={<AdminPage />} />
    </Routes>
  )
}

export default App