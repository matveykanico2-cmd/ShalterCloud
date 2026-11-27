"use client";

import Link from "next/link";
import { useState } from "react";
import { api, BASE_PATH } from "@/lib/client";
import { AuthInput } from "@/components/auth-form";
import { Logo } from "@/components/nav";

export default function PasswordRecoveryPage() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState(() => typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("token") ?? "");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const request = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const result = await api<{ devToken?: string }>("/api/auth/password/request", { method: "POST", body: { email } });
      if (result.devToken) {
        setToken(result.devToken);
        setMessage("Development delivery is enabled. The one-time token was loaded into the reset form.");
      } else {
        setMessage("If an account uses this email, a recovery link has been sent.");
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const reset = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      await api("/api/auth/password/reset", { method: "POST", body: { token, password } });
      setMessage("Password updated. You can now log in with the new password.");
      setPassword("");
      setTimeout(() => window.location.replace(`${BASE_PATH}/accounts/login`), 700);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full max-w-[350px]">
      <div className="mb-2.5 border-separator px-10 pb-6 pt-10 sm:border">
        <h1 className="mb-8 mt-2 text-center"><Logo className="text-[46px]" /></h1>
        <h2 className="mb-2 text-center text-lg font-bold">Reset password</h2>
        <p className="mb-6 text-center text-sm text-muted">Request a secure one-time link, or enter the token from your email.</p>
        <form onSubmit={request} className="flex flex-col gap-1.5">
          <AuthInput label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
          <button disabled={!email || busy} className="mt-2.5 rounded-lg bg-link py-[7px] text-sm font-semibold text-white hover:bg-link-hover disabled:opacity-70">
            {busy ? "Sending..." : "Send recovery link"}
          </button>
        </form>
        <form onSubmit={reset} className="mt-6 flex flex-col gap-1.5 border-t border-separator pt-6">
          <AuthInput label="Recovery token" value={token} onChange={setToken} autoComplete="one-time-code" />
          <AuthInput label="New password" type="password" value={password} onChange={setPassword} autoComplete="new-password" />
          <button disabled={!token || password.length < 8 || busy} className="mt-2.5 rounded-lg bg-fg py-[7px] text-sm font-semibold text-bg disabled:opacity-70">
            {busy ? "Updating..." : "Update password"}
          </button>
        </form>
        {message && <p className="mt-4 text-center text-sm text-link-text">{message}</p>}
        {error && <p className="mt-4 text-center text-sm text-danger">{error}</p>}
      </div>
      <div className="border-separator py-5 text-center text-sm sm:border">
        <Link href="/accounts/login" className="font-semibold text-link">Back to login</Link>
      </div>
    </div>
  );
}
