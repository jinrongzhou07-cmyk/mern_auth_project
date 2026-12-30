import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api, { errorMessage } from "../api";
import type { AuthResponse } from "../types";

interface LoginProps {
  onAuth: () => Promise<void>;
}

export default function Login({ onAuth }: LoginProps) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const change = (e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post<AuthResponse>("/login", form);
      if (!data.success) throw new Error(data.message);
      toast.success(data.message);
      await onAuth();
      navigate("/");
    } catch (error) {
      toast.error(errorMessage(error, "Login failed."));
    } finally { setBusy(false); }
  };

  return <main className="shell"><section className="card">
    <div className="eyebrow">WELCOME BACK</div><h1>Log in</h1>
    <p className="muted">Enter your credentials to continue.</p>
    <form onSubmit={submit}>
      <label>Email<input type="email" name="email" value={form.email} onChange={change} required placeholder="you@example.com" /></label>
      <label>Password<input type="password" name="password" value={form.password} onChange={change} required placeholder="Your password" /></label>
      <button disabled={busy}>{busy ? "Signing in…" : "Log in"}</button>
    </form>
    <p className="switch">New here? <Link to="/signup">Create an account</Link></p>
  </section></main>;
}
