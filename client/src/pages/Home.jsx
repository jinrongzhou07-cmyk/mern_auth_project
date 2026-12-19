import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../api";

export default function Home({ user, onLogout }) {
  const navigate = useNavigate();
  const logout = async () => {
    try {
      await api.post("/logout");
      onLogout();
      toast.success("You have logged out.");
      navigate("/login");
    } catch {
      toast.error("Could not log out. Please try again.");
    }
  };

  return <main className="shell"><section className="card dashboard">
    <div className="eyebrow">PROTECTED HOME PAGE</div>
    <div className="avatar">{(user.username || "U").charAt(0).toUpperCase()}</div>
    <h1>Welcome, {user.username}!</h1>
    <p className="muted">You are signed in. Your JWT cookie was verified by the Express backend.</p>
    <div className="account"><span>Signed-in email</span><strong>{user.email}</strong></div>
    <button className="secondary" onClick={logout}>Log out</button>
  </section></main>;
}
