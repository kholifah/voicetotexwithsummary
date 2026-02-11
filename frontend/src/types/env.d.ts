namespace NodeJS {
  interface ProcessEnv {
    // Required public variables
    NEXT_PUBLIC_SUPABASE_URL: string;
    NEXT_PUBLIC_SUPABASE_ANON_KEY: string;

    // Optional public variables
    NEXT_PUBLIC_API_BASE_URL?: string;
    NEXT_PUBLIC_ANALYTICS_ENABLED?: string;

    // Server-only variables (never in browser)
    SUPABASE_SERVICE_ROLE_KEY?: string;
    BACKEND_API_SECRET?: string;
    LOG_LEVEL?: string;

    // Next.js/Vercel variables
    NODE_ENV?: 'development' | 'production';
    VERCEL_ENV?: 'development' | 'preview' | 'production';
  }
}