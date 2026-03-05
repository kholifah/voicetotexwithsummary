import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(req: Request) {
  const { searchParams, origin } = new URL(req.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/onboarding/role";

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    
    if (error) {
      console.error("Code exchange error:", error);
      return NextResponse.redirect(new URL("/login?error=auth_callback", origin));
    }
  }

  // Redirect ke onboarding untuk setup role & nama (Google OAuth akan masuk sini)
  const response = NextResponse.redirect(new URL(next, origin));
  return response;
}
