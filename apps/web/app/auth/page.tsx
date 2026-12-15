"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { confirmPasswordReset, currentUser, deleteAccount, login, logout, register, requestPasswordReset, revokeAllSessions, type PublicUser } from "../lib/api-client";

type Mode = "login" | "register" | "recovery";

export default function AuthPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [recoveryToken, setRecoveryToken] = useState("");
  const [recoveryRequested, setRecoveryRequested] = useState(false);
  const [accountPassword, setAccountPassword] = useState("");
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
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
      if (mode === "recovery") {
        if (!recoveryRequested) {
          const response = await requestPasswordReset(email);
          setRecoveryRequested(true);
          setMessage(response.message);
        } else {
          const response = await confirmPasswordReset(recoveryToken, password);
          setMode("login");
          setRecoveryRequested(false);
          setPassword("");
          setRecoveryToken("");
          setMessage(response.message);
        }
        return;
      }
      const response = mode === "login" ? await login({ email, password }) : await register({ displayName, email, password });
      setUser(response.user);
      setMessage("Your secure web session is active.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to complete authentication.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true); setMessage(null);
    try { await logout(); setUser(null); setMessage("You have been signed out."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Unable to sign out."); }
    finally { setBusy(false); }
  }

  async function revokeSessions() {
    setBusy(true); setMessage(null);
    try { await revokeAllSessions(); setUser(null); setMessage("All active sessions were revoked."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Unable to revoke sessions."); }
    finally { setBusy(false); }
  }

  async function removeAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (deleteConfirmation !== "DELETE") { setMessage("Type DELETE to confirm account removal."); return; }
    setBusy(true); setMessage(null);
    try { await deleteAccount(accountPassword); setUser(null); setAccountPassword(""); setDeleteConfirmation(""); setMessage("Your account and associated personal data were deleted."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Unable to delete the account."); }
    finally { setBusy(false); }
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
          <div className="auth-success">
            <p role="status">Signed in as {user.email}.</p>
            <div className="account-actions">
              <Link className="primary-button" href="/">Continue to conversation</Link>
              <button className="secondary-button" disabled={busy} onClick={() => void signOut()} type="button">Sign out</button>
              <button className="text-button" disabled={busy} onClick={() => void revokeSessions()} type="button">Revoke all sessions</button>
            </div>
            <form className="delete-account-form" onSubmit={(event) => void removeAccount(event)}>
              <p className="section-kicker">Delete account</p>
              <p>Re-enter your password and type DELETE. This permanently removes your account, sessions, reset records, conversations, and messages.</p>
              <input required type="password" placeholder="Current password" value={accountPassword} onChange={(event) => setAccountPassword(event.target.value)} autoComplete="current-password" />
              <input required placeholder="Type DELETE" value={deleteConfirmation} onChange={(event) => setDeleteConfirmation(event.target.value)} />
              <button className="danger-button" disabled={busy} type="submit">Delete personal data</button>
            </form>
            {message ? <p className="auth-message" role="status">{message}</p> : null}
          </div>
        ) : (
          <form className="auth-form" onSubmit={submit}>
            {mode === "register" ? <label>Display name<input required value={displayName} onChange={(event) => setDisplayName(event.target.value)} autoComplete="name" /></label> : null}
            <label>Email<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" /></label>
            {mode === "recovery" && recoveryRequested ? <label>Recovery token<input required value={recoveryToken} onChange={(event) => setRecoveryToken(event.target.value)} autoComplete="one-time-code" /><small>The current local API does not deliver tokens. Enter a token supplied by an approved recovery channel.</small></label> : null}
            {mode !== "recovery" || recoveryRequested ? <label>{mode === "recovery" ? "New password" : "Password"}<input required minLength={12} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} /><small>At least 12 characters with upper, lower and a number.</small></label> : null}
            <button className="primary-button auth-submit" disabled={busy} type="submit">{busy ? "Working…" : mode === "login" ? "Sign in" : mode === "register" ? "Create account" : recoveryRequested ? "Set new password" : "Request recovery"}</button>
            {message ? <p className="auth-message" role="status">{message}</p> : null}
            {mode === "login" ? <button className="text-button auth-switch" type="button" onClick={() => { setMode("recovery"); setMessage(null); }}>{"Forgot password?"}</button> : null}
            <button className="text-button auth-switch" type="button" onClick={() => { setMode(mode === "login" || mode === "recovery" ? "register" : "login"); setRecoveryRequested(false); setMessage(null); }}>{mode === "register" ? "Already have an account? Sign in" : "Need an account? Create one"}</button>
          </form>
        )}
        <p className="auth-note">Authentication is connected to the local API in this milestone. No AI provider or raw audio is enabled.</p>
      </section>
    </main>
  );
}
