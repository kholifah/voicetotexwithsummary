/**
 * Environment variable validation and access.
 * Runs at build time and runtime.
 * Ensures all required vars exist before app starts.
 */

type Environment = 'local' | 'staging' | 'production';

const NODE_ENV = process.env.NODE_ENV || 'development';
const VERCEL_ENV = process.env.VERCEL_ENV || 'development';

/**
 * Determine environment: prefer VERCEL_ENV, fallback to NODE_ENV
 */
function getEnvironment(): Environment {
  if (VERCEL_ENV === 'production') return 'production';
  if (VERCEL_ENV === 'preview') return 'staging';
  if (NODE_ENV === 'production') return 'production';
  return 'local';
}

/**
 * Get optional env var with typed default
 */
function getOptional(key: string, defaultValue: string = ''): string {
  return process.env[key] || defaultValue;
}

/**
 * Get optional boolean env var
 */
function getOptionalBoolean(key: string, defaultValue: boolean = false): boolean {
  const value = process.env[key];
  if (value === undefined) return defaultValue;
  return value === 'true' || value === '1';
}

/**
 * Public environment configuration (safe for browser)
 * All NEXT_PUBLIC_ variables are automatically exposed to browser
 * IMPORTANT: Direct references allow Next.js to inline values at build time
 * Do NOT use getRequired() or string keys for variables that need to be inlined
 */
export const publicEnv = {
  // Supabase - directly reference so Next.js can inline at build time
  supabase: {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
  },

  // API Configuration
  api: {
    // Use this on client and in Route Handlers
    baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || (
      process.env.NODE_ENV === 'production'
        ? 'https://api.yourdomain.com'
        : 'http://localhost:5001'
    ),
  },

  // Feature flags
  features: {
    analytics: (process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === 'true' || process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === '1') || true,
  },
} as const;

/**
 * Validate that required public variables are available
 * This runs when modules are loaded to fail fast
 */
function validatePublicEnv(): void {
  const missing: string[] = [];
  
  if (!publicEnv.supabase.url) {
    missing.push('NEXT_PUBLIC_SUPABASE_URL');
  }
  
  if (!publicEnv.supabase.anonKey) {
    missing.push('NEXT_PUBLIC_SUPABASE_ANON_KEY');
  }
  
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}\n` +
      `Check your .env.local, .env.${VERCEL_ENV}, or system environment.`
    );
  }
}

// Validate on module load
validatePublicEnv();

/**
 * Private environment configuration (server-only)
 * These vars are NOT exposed to browser bundle
 */
export const privateEnv = {
  // Supabase
  supabase: {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    serviceRoleKey: getOptional(
      'SUPABASE_SERVICE_ROLE_KEY',
      // If not provided, fall back to anon key (less secure, but works)
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
    ),
  },

  // Backend API (if you have a backend)
  api: {
    baseUrl: getOptional(
      'BACKEND_API_URL',
      publicEnv.api.baseUrl
    ),
    secret: getOptional('BACKEND_API_SECRET', ''),
  },

  // Logging
  logging: {
    level: (getOptional('LOG_LEVEL', 'info')) as 'debug' | 'info' | 'warn' | 'error',
  },
} as const;

/**
 * Current environment
 */
export const environment = {
  current: getEnvironment(),
  isDevelopment: NODE_ENV === 'development',
  isStaging: VERCEL_ENV === 'preview',
  isProduction: VERCEL_ENV === 'production',
} as const;
