"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { dataAccess, handleDataAccessError } from "@/lib/data-access";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type RoleMeta = "dokter_patologi" | "dokter_hewan";
function roleToMode(role?: string): "patologi" | "dokter_hewan" {
  return role === "dokter_hewan" ? "dokter_hewan" : "patologi";
}

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const persistRoleLocally = (role?: string) => {
    // Persist only summaryMode (canonical). Keep legacy `role` in metadata but avoid duplicating it locally.
    const mode = roleToMode(role);
    try { localStorage.setItem("summaryMode", mode); } catch {}
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setLoading(true);

    try {
      await dataAccess.supabase.auth.signIn(email, password);

      // Ambil user & role setelah sign-in
      const user = await dataAccess.supabase.auth.getUser();

    // Prefer summary_mode from metadata; fall back to legacy role mapping if needed.
    const summary = (user?.user_metadata as any)?.summary_mode as string | undefined;
    let mode: "patologi" | "dokter_hewan" | null = null;
    if (summary === "dokter_hewan") mode = "dokter_hewan";
    else if (summary === "patologi") mode = "patologi";

    // Legacy fallback: if summary_mode absent, derive from user_metadata.role (older accounts)
    if (!mode) {
      const role = (user?.user_metadata?.role as RoleMeta | undefined);
      if (role === "dokter_hewan") mode = "dokter_hewan";
      else if (role === "dokter_patologi") mode = "patologi";
    }

    if (!mode) {
      // Still missing: send user to onboarding to pick mode
      router.push("/onboarding/role?next=/dashboard");
      return;
    }

      // persist and continue (only summaryMode)
      try { localStorage.setItem("summaryMode", mode); } catch {}
      router.push("/dashboard");
    } catch (error) {
      setErr(handleDataAccessError(error));
    } finally {
      setLoading(false);
    }
  };

  const onGoogle = async () => {
    setErr(null);
    setLoading(true);
    try {
      await dataAccess.supabase.auth.signInWithOAuth('google');
    } catch (error) {
      setErr(handleDataAccessError(error));
    } finally {
      setLoading(false);
    }
  };

  const onForgot = async () => {
    if (!email) {
      setErr("Please enter your email address first to reset password.");
      return;
    }
    setErr(null);
    setLoading(true);
    try {
      await dataAccess.supabase.auth.resetPassword(email);
      setResetSent(true);
    } catch (error) {
      setErr(handleDataAccessError(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Card className="w-full max-w-md p-8 flex flex-col gap-6 shadow-lg">
        <h1 className="text-2xl font-bold text-center">Welcome Back</h1>
        <p className="text-center text-muted-foreground mb-2 text-sm">
          Sign in to your account to continue
        </p>

        {err && (
          <div className="bg-destructive/10 text-destructive text-sm rounded-md px-4 py-2 mb-2">
            {err}
          </div>
        )}
        {resetSent && (
          <div className="bg-green-100 text-green-700 text-sm rounded-md px-4 py-2 mb-2">
            Password reset link has been sent to your email.
          </div>
        )}

        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <Input
              type="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <Input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>
          <div className="flex justify-end">
            <Button
              type="button"
              onClick={onForgot}
              disabled={loading}
              className="px-0 text-sm underline text-primary bg-transparent hover:bg-transparent shadow-none border-0"
              tabIndex={0}
            >
              Forgot Password?
            </Button>
          </div>
          <Button type="submit" disabled={loading} className="w-full font-semibold">
            {loading ? "Signing in..." : "Log In"}
          </Button>
        </form>

        <div className="flex items-center gap-2 my-2 text-muted-foreground text-xs">
          <div className="flex-1 h-px bg-border" />
          <span>or continue with</span>
          <div className="flex-1 h-px bg-border" />
        </div>

        <Button type="button" variant="outline" onClick={onGoogle} disabled={loading} className="w-full flex items-center gap-2 font-semibold">
          <span className="text-lg">G</span> Log in with Google
        </Button>

        <p className="text-center text-xs text-muted-foreground mt-2">
          Don&apos;t have an account? <a href="/register" className="underline">Sign up now</a>
        </p>
      </Card>
      <div className="hidden md:block ml-12">
        <img src="/login.jpg" alt="Login Illustration" className="rounded-xl shadow-md w-80 h-auto object-cover" />
      </div>
    </div>
  );
}