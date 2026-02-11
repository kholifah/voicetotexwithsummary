"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { dataAccess, handleDataAccessError } from "@/lib/data-access";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function RegisterPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [summaryMode, setSummaryMode] = useState<"patologi" | "dokter_hewan">("patologi");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm]   = useState("");
  const [err, setErr]           = useState<string | null>(null);
  const [info, setInfo]         = useState<string | null>(null);
  const [loading, setLoading]   = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null); setInfo(null);

    if (password !== confirm) return setErr("Password confirmation does not match.");

    setLoading(true);
    try {
      // Persist only summary_mode; don't duplicate with `role`.
      const response = await dataAccess.supabase.auth.signUp(email, password);

      if (!response.data?.session) {
        // If the server returns info about email confirmation, show it
        const serverMsg = (response as any)?.user?.confirmation_sent_at ? "Confirmation email should have been sent." : undefined;
        setInfo(serverMsg || "Registration successful. Please verify your email, then sign in.");
      } else {
        router.push("/dashboard");
      }
    } catch (error) {
      setErr(handleDataAccessError(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted">
      <Card className="w-full max-w-md p-8 flex flex-col gap-6 shadow-lg">
        <h1 className="text-2xl font-bold text-center">Create Account</h1>
        <p className="text-center text-muted-foreground mb-2 text-sm">
          Join us today and start your journey
        </p>

        {err && (
          <div className="bg-destructive/10 text-destructive text-sm rounded-md px-4 py-2 mb-2">
            {err}
          </div>
        )}
        {info && (
          <div className="bg-green-100 text-green-700 text-sm rounded-md px-4 py-2 mb-2">
            {info}
          </div>
        )}

        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Username</label>
              <Input
                placeholder="Choose a username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoComplete="username"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Role</label>
              <select
                value={summaryMode}
                onChange={(e) => setSummaryMode(e.target.value as "patologi" | "dokter_hewan")}
                aria-label="Pilih mode ringkasan"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <option value="patologi">Pathologist</option>
                <option value="dokter_hewan">Veterinarian</option>
              </select>
            </div>
          </div>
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
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Confirm Password</label>
            <Input
              type="password"
              placeholder="Confirm your password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
            />
          </div>
          <Button type="submit" disabled={loading} className="w-full font-semibold">
            {loading ? "Creating..." : "Create Account"}
          </Button>
        </form>

        <p className="text-center text-xs text-muted-foreground mt-2">
          Already have an account? <a href="/login" className="underline">Sign in</a>
        </p>
      </Card>
      <div className="hidden md:block ml-12">
        <img src="/login.jpg" alt="Register Illustration" className="rounded-xl shadow-md w-80 h-auto object-cover" />
      </div>
    </div>
  );
}