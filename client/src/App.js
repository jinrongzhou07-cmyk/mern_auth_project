import { Navigate, Route, Routes } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "./api";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  const refreshUser = async () => {
    try {
      const { data } = await api.post("/");
      setUser(data.status ? { username: data.user, email: data.email } : null);
    } catch {
      setUser(null);
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => { refreshUser(); }, []);

  if (checking) return <main className="shell"><p>Checking your session…</p></main>;

  return (
    <Routes>
      <Route path="/signup" element={user ? <Navigate to="/" /> : <Signup onAuth={refreshUser} />} />
      <Route path="/login" element={user ? <Navigate to="/" /> : <Login onAuth={refreshUser} />} />
      <Route path="/" element={user ? <Home user={user} onLogout={() => setUser(null)} /> : <Navigate to="/login" />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
