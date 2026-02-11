"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { dataAccess, handleDataAccessError } from "@/lib/data-access";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type SummaryMode = "patologi" | "dokter_hewan";

function OnboardingRolePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [selectedMode, setSelectedMode] = useState<SummaryMode>("patologi");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Check apakah user sudah authenticated
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const user = await dataAccess.supabase.auth.getUser();
        
        if (!user) {
          // Tidak ada user, redirect ke login
          router.push("/login");
          return;
        }

        // Check apakah sudah punya summary_mode & username di metadata
        const metadata = user.user_metadata as any;
        if (metadata?.summary_mode && metadata?.username) {
          // Sudah punya, redirect ke dashboard
          router.push("/dashboard");
          return;
        }

        // Set initial values dari user metadata jika ada
        if (metadata?.summary_mode) {
          setSelectedMode(metadata.summary_mode);
        }
        if (metadata?.username) {
          setFullName(metadata.username);
        }

        setCheckingAuth(false);
      } catch (err) {
        console.error("Auth check error:", err);
        router.push("/login");
      }
    };

    checkAuth();
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError("Please enter your name");
      return;
    }

    if (fullName.trim().length < 2) {
      setError("Name must be at least 2 characters");
      return;
    }

    setLoading(true);

    try {
      // Get session
      const session = await dataAccess.supabase.auth.getSession();

      if (!session?.user) {
        setError("Session expired. Please login again.");
        setLoading(false);
        return;
      }

      const user = session.user;

      // 1. Update user metadata dengan summary_mode dan username
      await dataAccess.supabase.auth.updateUser({
        data: {
          summary_mode: selectedMode,
          username: fullName.trim(),
        },
      });

      // 2. Update profiles table
      try {
        await dataAccess.supabase.db.update(
          "profiles",
          {
            full_name: fullName.trim(),
            role: selectedMode,
            updated_at: new Date().toISOString(),
          },
          { id: user.id }
        );
      } catch {
        // Try insert if update fails (new user)
        await dataAccess.supabase.db.insert("profiles", {
          id: user.id,
          full_name: fullName.trim(),
          role: selectedMode,
          updated_at: new Date().toISOString(),
        });
      }

      // Persist ke localStorage
      try {
        localStorage.setItem("summaryMode", selectedMode);
      } catch {}

      // Redirect ke dashboard
      const nextUrl = searchParams.get("next") || "/dashboard";
      router.push(nextUrl);
    } catch (err) {
      setError(handleDataAccessError(err));
      setLoading(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Card className="w-full max-w-md p-8 text-center">
          <p className="text-muted-foreground">Loading...</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted">
      <Card className="w-full max-w-md p-8">
        <h1 className="text-2xl font-bold mb-2 text-center">Welcome! <span role="img" aria-label="wave">👋</span></h1>
        <p className="text-center text-muted-foreground mb-6 text-sm">
          Let&apos;s set up your profile. Choose your role and enter your name.
        </p>
        {error && (
          <div className="mb-4 text-destructive text-center text-sm font-medium">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">Select Your Role</label>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <button
                type="button"
                aria-pressed={selectedMode === "patologi"}
                onClick={() => setSelectedMode("patologi")}
                className={`flex flex-col items-center justify-center p-4 rounded-lg border transition-all text-center focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ${selectedMode === "patologi" ? "border-primary bg-primary/10" : "border-muted bg-background"}`}
              >
                <span className="text-2xl mb-1">🔬</span>
                <span className={`font-semibold text-sm mb-1 ${selectedMode === "patologi" ? "text-primary" : "text-foreground"}`}>Pathologist</span>
                <span className="text-xs text-muted-foreground">Medical Analysis</span>
              </button>
              <button
                type="button"
                aria-pressed={selectedMode === "dokter_hewan"}
                onClick={() => setSelectedMode("dokter_hewan")}
                className={`flex flex-col items-center justify-center p-4 rounded-lg border transition-all text-center focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ${selectedMode === "dokter_hewan" ? "border-primary bg-primary/10" : "border-muted bg-background"}`}
              >
                <span className="text-2xl mb-1">🐾</span>
                <span className={`font-semibold text-sm mb-1 ${selectedMode === "dokter_hewan" ? "text-primary" : "text-foreground"}`}>Veterinarian</span>
                <span className="text-xs text-muted-foreground">Animal Medicine</span>
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="fullName" className="block text-sm font-medium mb-2">Full Name</label>
            <Input
              id="fullName"
              type="text"
              placeholder="Enter your full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              disabled={loading}
              autoComplete="name"
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Setting up..." : "Continue to Dashboard"}
          </Button>
        </form>
      </Card>
      <div className="hidden md:block ml-12">
        <img src="/login.jpg" alt="Onboarding Illustration" className="rounded-xl w-80 h-auto object-cover shadow-lg" />
      </div>
    </div>
  );
}

export default function OnboardingRolePage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <OnboardingRolePageContent />
    </Suspense>
  );
}
