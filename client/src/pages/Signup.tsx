import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api, { errorMessage } from "../api";
import type { AuthResponse } from "../types";

interface SignupProps {
  onAuth: () => Promise<void>;
}

export default function Signup({ onAuth }: SignupProps) {
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const change = (e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post<AuthResponse>("/signup", form);
      if (!data.success) throw new Error(data.message);
      toast.success(data.message);
      await onAuth();
      navigate("/");
    } catch (error) {
      toast.error(errorMessage(error, "Signup failed."));
    } finally { setBusy(false); }
  };

  return <main className="shell"><section className="card">
    <div className="eyebrow">MERN AUTHENTICATION</div><h1>Create account</h1>
    <p className="muted">Sign up to access your secure dashboard.</p>
    <form onSubmit={submit}>
      <label>Username<input name="username" value={form.username} onChange={change} minLength={2} required placeholder="Your name" /></label>
      <label>Email<input type="email" name="email" value={form.email} onChange={change} required placeholder="you@example.com" /></label>
      <label>Password<input type="password" name="password" value={form.password} onChange={change} minLength={8} required placeholder="At least 8 characters" /></label>
      <button disabled={busy}>{busy ? "Creating account…" : "Sign up"}</button>
    </form>
    <p className="switch">Already registered? <Link to="/login">Log in</Link></p>
  </section></main>;
}
