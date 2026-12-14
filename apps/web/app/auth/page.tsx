"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { currentUser, login, register, type PublicUser } from "../lib/api-client";

type Mode = "login" | "register";

export default function AuthPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState<PublicUser | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void currentUser().then((response) => setUser(response.user)).catch(() => undefined);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const response = mode === "login" ? await login({ email, password }) : await register({ displayName, email, password });
      setUser(response.user);
      setMessage("Your secure web session is active.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to complete authentication.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card" aria-labelledby="auth-title">
        <Link className="auth-back" href="/">← Back to workspace</Link>
        <div className="brand-lockup auth-brand">
          <div className="brand-mark">U</div>
          <div><p className="brand-name">Universal</p><p className="brand-caption">meaning, connected</p></div>
        </div>
        <p className="section-kicker">Private workspace access</p>
        <h1 id="auth-title">{user ? `Welcome, ${user.displayName}` : mode === "login" ? "Return to your workspace." : "Create your workspace."}</h1>
        {user ? (
          <div className="auth-success" role="status">
            <p>Signed in as {user.email}.</p>
            <Link className="primary-button" href="/">Continue to conversation</Link>
          </div>
        ) : (
          <form className="auth-form" onSubmit={submit}>
            {mode === "register" ? <label>Display name<input required value={displayName} onChange={(event) => setDisplayName(event.target.value)} autoComplete="name" /></label> : null}
            <label>Email<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" /></label>
            <label>Password<input required minLength={12} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} /><small>At least 12 characters with upper, lower and a number.</small></label>
            <button className="primary-button auth-submit" disabled={busy} type="submit">{busy ? "Working…" : mode === "login" ? "Sign in" : "Create account"}</button>
            {message ? <p className="auth-message" role="status">{message}</p> : null}
            <button className="text-button auth-switch" type="button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setMessage(null); }}>{mode === "login" ? "Need an account? Create one" : "Already have an account? Sign in"}</button>
          </form>
        )}
        <p className="auth-note">Authentication is connected to the local API in this milestone. No AI provider or raw audio is enabled.</p>
      </section>
    </main>
  );
}
