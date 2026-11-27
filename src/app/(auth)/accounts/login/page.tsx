"use client";

import Link from "next/link";
import { useState } from "react";
import { api, BASE_PATH } from "@/lib/client";
import { AuthInput, Divider } from "@/components/auth-form";
import { Logo } from "@/components/nav";

export default function LoginPage() {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [twoFactor, setTwoFactor] = useState("");
  const [needsTwoFactor, setNeedsTwoFactor] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await api<{ requiresTwoFactor?: boolean }>("/api/auth/login", { body: { login, password } });
      if (result.requiresTwoFactor) setNeedsTwoFactor(true);
      else window.location.replace(`${BASE_PATH}/`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/api/auth/2fa/verify", { method: "POST", body: { code: twoFactor } });
      window.location.replace(`${BASE_PATH}/`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="w-full max-w-[350px]">
      <div className="mb-2.5 border-separator px-10 pb-6 pt-10 sm:border">
        <h1 className="mb-8 mt-2 text-center">
          <Logo className="text-[46px]" />
        </h1>
        {needsTwoFactor ? <form onSubmit={verify} className="flex flex-col gap-1.5">
          <p className="mb-2 text-center text-sm text-muted">Enter the 6-digit code from your authenticator app, or a backup code.</p>
          <AuthInput label="Authentication code" value={twoFactor} onChange={setTwoFactor} autoComplete="one-time-code" />
          <button disabled={!twoFactor || busy} className="mt-2.5 rounded-lg bg-link py-[7px] text-sm font-semibold text-white hover:bg-link-hover disabled:opacity-70">{busy ? "Checking..." : "Verify"}</button>
        </form> : <form onSubmit={submit} className="flex flex-col gap-1.5">
          <AuthInput label="Phone number, username, or email" value={login} onChange={setLogin} autoComplete="username" />
          <AuthInput label="Password" type="password" value={password} onChange={setPassword} autoComplete="current-password" />
          <button
            disabled={!login || password.length < 8 || busy}
            className="mt-2.5 rounded-lg bg-link py-[7px] text-sm font-semibold text-white hover:bg-link-hover disabled:opacity-70"
          >
            {busy ? "Logging in..." : "Log in"}
          </button>
        </form>}
        <Divider />
        {error && <p className="mt-4 text-center text-sm text-danger">{error}</p>}
        <Link href="/accounts/password/reset" className="mt-4 block text-center text-xs text-link-text hover:text-link">Forgot password?</Link>
      </div>
      <div className="border-separator py-5 text-center sm:border">
        Don&apos;t have an account?{" "}
        <Link href="/accounts/emailsignup" className="font-semibold text-link">
          Sign up
        </Link>
      </div>
    </div>
  );
}
