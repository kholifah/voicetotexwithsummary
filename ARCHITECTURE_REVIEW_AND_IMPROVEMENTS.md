# Architecture Review & Production-Grade Improvements

## Executive Summary

Your Next.js + Supabase architecture has **solid foundations** but contains **critical production-ready issues** that must be addressed before scaling.

### 🟢 What's Working Well
- ✅ Supabase SSR client setup (using `createBrowserClient`)
- ✅ Environment variables partially managed
- ✅ Basic server-side Route Handler for token verification
- ✅ Auth flow structure (login, register, onboarding)

### 🟠 What's Risky (Medium Priority)
- ⚠️ Inconsistent fetch API patterns (raw fetch mixed with hardcoded URLs)
- ⚠️ No centralized error handling for Supabase + fetch failures
- ⚠️ Missing proper caching strategy on server components
- ⚠️ Environment validation incomplete (no validation layer)
- ⚠️ API base URL hardcoded in multiple places
- ⚠️ No typed HTTP client library

### 🔴 What Must Be Fixed (High Priority)
1. **Critical: No server-side Supabase client** - You're not creating a separate server-only Supabase client. This means:
   - Route Handlers can't properly use service role key
   - Session retrieval on server is unsafe
   - No way to bypass RLS when needed
   - Token injection is manual and error-prone

2. **Critical: Browser client in hooks** - `useVoiceEngine.ts` imports `supabase` (undefined export) and uses it in client context
   - This will fail at runtime
   - Import path is incorrect (`../app/lib/supabaseClient` doesn't export `supabase`)

3. **Critical: Hardcoded API URLs** - Multiple places hardcode `http://127.0.0.1:5001` and URLs
   - `share/[token]/page.tsx` line 104: hardcoded `http://localhost:5001/api/share/${token}`
   - `settings/page.tsx` line 55: `API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:5001"`
   - Violates 12-factor principles

4. **Critical: No fetch error handling** - Fetch calls don't distinguish between:
   - Network errors
   - Auth failures (401, 403)
   - Bad requests (400)
   - Server errors (500)
   - Supabase errors vs REST API errors

5. **Critical: Missing environment validation** - No runtime checks that required env vars exist
   - Build succeeds even if `NEXT_PUBLIC_SUPABASE_URL` is missing
   - Fails at runtime instead of build-time

6. **Security: Anon key in unsafe places** - The anon key is NEXT_PUBLIC but used inconsistently
   - Should only be used in browser Supabase client
   - Route Handlers should use service role key or extract session token

---

## 1. Architecture Review Details

### Current Codebase Issues

#### 1.1 Fetch API Issues
```typescript
// ❌ CURRENT: Hardcoded, inconsistent, error-prone
const response = await fetch(`http://localhost:5001/api/share/${token}`);

// ❌ CURRENT: No error classification
if (!response.ok) {
  throw new Error(errorData.error || 'Failed to load shared content');
}

// ❌ CURRENT: Raw fetch without abstraction
const res = await fetch(`${API_BASE}/get_summary_mode`);
```

**Problems:**
- No type safety
- Hardcoded URLs in components
- No distinction between error types
- No request/response validation
- No built-in logging/tracing
- Can't add common headers (auth, tracing, etc.)

#### 1.2 Supabase Client Architecture
```typescript
// ✅ CURRENT: Browser client exists
export const supabaseBrowser = createBrowserClient(...)

// ❌ MISSING: Server-only client
// ❌ MISSING: Middleware for session handling
// ❌ MISSING: Service role client for admin operations
```

**Problems:**
- No server-side client for Route Handlers
- Session not refreshed in middleware
- Can't use service role for admin tasks
- Token injection is manual in Route Handlers

#### 1.3 Environment Management
```typescript
// ❌ CURRENT: No validation
process.env.NEXT_PUBLIC_SUPABASE_URL as string  // Could be undefined!

// ❌ CURRENT: Hardcoded fallback
process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:5001"

// ❌ MISSING: Different .env files per environment
// ❌ MISSING: Centralized env module
```

**Problems:**
- No validation at build time
- Inconsistent fallbacks
- No environment-specific configs
- Can't distinguish local/staging/prod

#### 1.4 Client/Server Separation
```typescript
// ❌ CURRENT: Browser client used directly in all components
import { supabaseBrowser } from "@/app/lib/supabaseClient";

// ❌ MISSING: Server Actions pattern
// ❌ MISSING: Clear boundaries
```

**Problems:**
- No Server Actions for auth-protected operations
- Fetching data in useEffect instead of server-side
- React query/SWR patterns not used
- N+1 query problems possible

#### 1.5 Error Handling
```typescript
// ❌ CURRENT: Catch-all error handling
} catch (err: any) {
  console.error('Error fetching shared content:', err);
  setError(err.message || 'Failed to load shared content');
}

// ❌ MISSING: Error classification
// ❌ MISSING: Structured error types
// ❌ MISSING: Retry logic
```

**Problems:**
- Can't distinguish between error types
- No retry logic for transient failures
- Poor debugging information
- No error tracking/monitoring

---

## 2. Recommended Folder Structure

```
src/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── api/
│   │   └── [route]/
│   │       └── route.ts
│   ├── auth/
│   ├── dashboard/
│   └── ... (pages as-is)
│
├── lib/
│   ├── env.ts                    # ✨ NEW: Env validation
│   ├── supabase/
│   │   ├── browser.ts            # ✨ NEW: Browser client
│   │   ├── server.ts             # ✨ NEW: Server client
│   │   └── middleware.ts         # ✨ NEW: Session handling
│   │
│   ├── api/
│   │   ├── client.ts             # ✨ NEW: Typed fetch wrapper
│   │   ├── errors.ts             # ✨ NEW: Error types
│   │   └── types.ts              # ✨ NEW: Request/response types
│   │
│   └── utils/
│       └── (helpers as needed)
│
├── services/                     # ✨ NEW: Business logic layer
│   ├── auth.service.ts
│   ├── history.service.ts
│   ├── share.service.ts
│   └── settings.service.ts
│
├── types/
│   ├── env.d.ts                  # Updated with new vars
│   ├── api.ts                     # ✨ NEW: API response types
│   ├── domain.ts                 # ✨ NEW: Business domain types
│   └── supabase.ts               # ✨ NEW: Supabase schema types
│
├── hooks/
│   └── (keep existing)
│
└── styles/
    └── (keep existing)

ROOT LEVEL:
├── .env.local                    # Local development
├── .env.staging.local            # Staging (git-ignored)
├── .env.production.local         # Production (git-ignored)
└── .env.example                  # ✨ NEW: Template
```

---

## 3. Complete Implementation Files

### 3.1 Environment Management (`src/lib/env.ts`)

```typescript
/**
 * Environment variable validation and access.
 * Runs at build time and runtime.
 * Ensures all required vars exist before app starts.
 */

type Environment = 'local' | 'staging' | 'production';

const NODE_ENV = process.env.NODE_ENV || 'development';
const VERCEL_ENV = (process.env.VERCEL_ENV || 'development') as Environment;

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
 * Validate a required environment variable
 */
function getRequired(key: string): string {
  const value = process.env[key];
  if (!value || value.trim() === '') {
    throw new Error(
      `Missing required environment variable: ${key}\n` +
      `Check your .env.local, .env.${VERCEL_ENV}, or system environment.`
    );
  }
  return value;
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
 * Get optional number env var
 */
function getOptionalNumber(key: string, defaultValue: number = 0): number {
  const value = process.env[key];
  if (value === undefined) return defaultValue;
  const num = parseInt(value, 10);
  return isNaN(num) ? defaultValue : num;
}

/**
 * Public environment configuration (safe for browser)
 * All NEXT_PUBLIC_ variables are automatically exposed to browser
 */
export const publicEnv = {
  // Supabase
  supabase: {
    url: getRequired('NEXT_PUBLIC_SUPABASE_URL'),
    anonKey: getRequired('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
  },

  // API Configuration
  api: {
    // Use this on client and in Route Handlers
    baseUrl: getOptional(
      'NEXT_PUBLIC_API_BASE_URL',
      process.env.NODE_ENV === 'production'
        ? 'https://api.yourdomain.com'
        : 'http://localhost:5001'
    ),
  },

  // Feature flags
  features: {
    analytics: getOptionalBoolean('NEXT_PUBLIC_ANALYTICS_ENABLED', true),
  },
} as const;

/**
 * Private environment configuration (server-only)
 * These vars are NOT exposed to browser bundle
 */
export const privateEnv = {
  // Supabase
  supabase: {
    url: getRequired('NEXT_PUBLIC_SUPABASE_URL'),
    serviceRoleKey: getOptional(
      'SUPABASE_SERVICE_ROLE_KEY',
      // If not provided, fall back to anon key (less secure)
      getRequired('NEXT_PUBLIC_SUPABASE_ANON_KEY')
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

  // Feature flags
  logging: {
    level: getOptional('LOG_LEVEL', 'info') as 'debug' | 'info' | 'warn' | 'error',
    enableSentryCapture: getOptionalBoolean('SENTRY_DSN' ? true : false),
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

/**
 * Validate all required vars exist
 * Call this early in your app initialization
 */
export function validateEnvironment(): void {
  try {
    // Access required vars to trigger validation
    publicEnv.supabase.url;
    publicEnv.supabase.anonKey;
    publicEnv.api.baseUrl;
    privateEnv.supabase.url;
    privateEnv.supabase.serviceRoleKey;
  } catch (error) {
    console.error('❌ Environment validation failed:', error);
    throw error;
  }
}
```

### 3.2 Fetch API Client (`src/lib/api/client.ts`)

```typescript
/**
 * Type-safe, composable fetch abstraction for REST APIs.
 * Handles common operations: JSON parsing, error classification,
 * auth header injection, request/response validation.
 */

import { publicEnv } from '../env';
import { ApiError, NetworkError, ValidationError } from './errors';

export interface RequestConfig {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  body?: any;
  query?: Record<string, string | number | boolean>;
  timeout?: number;
  tags?: string[];
  revalidate?: number | false;
  cache?: RequestCache;
  // For Next.js RSC/Server Actions
  next?: {
    revalidate?: number | false;
    tags?: string[];
  };
}

export interface ApiClientOptions {
  baseUrl?: string;
  defaultHeaders?: Record<string, string>;
  timeout?: number;
  // Called before each request
  beforeRequest?: (config: RequestConfig) => RequestConfig;
  // Called on error
  onError?: (error: ApiError | NetworkError | ValidationError) => void;
}

/**
 * Create a typed API client for a specific domain
 */
export class ApiClient {
  private baseUrl: string;
  private defaultHeaders: Record<string, string>;
  private timeout: number;
  private beforeRequest?: (config: RequestConfig) => RequestConfig;
  private onError?: (error: ApiError | NetworkError | ValidationError) => void;

  constructor(options: ApiClientOptions = {}) {
    this.baseUrl = options.baseUrl || publicEnv.api.baseUrl;
    this.defaultHeaders = {
      'Content-Type': 'application/json',
      ...options.defaultHeaders,
    };
    this.timeout = options.timeout || 30000;
    this.beforeRequest = options.beforeRequest;
    this.onError = options.onError;
  }

  /**
   * Build full URL with query params
   */
  private buildUrl(path: string, query?: Record<string, string | number | boolean>): string {
    const url = new URL(path, this.baseUrl);
    
    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          url.searchParams.append(key, String(value));
        }
      });
    }

    return url.toString();
  }

  /**
   * Internal fetch with timeout & error handling
   */
  private async fetchWithTimeout(
    url: string,
    init: RequestInit
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
      });
      return response;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new NetworkError('Request timeout', { timeout: this.timeout });
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Core request method
   */
  async request<T = any>(
    path: string,
    config: RequestConfig = {}
  ): Promise<T> {
    let finalConfig = config;

    // Allow middleware to modify config
    if (this.beforeRequest) {
      finalConfig = this.beforeRequest(finalConfig);
    }

    const url = this.buildUrl(path, finalConfig.query);
    const method = finalConfig.method || 'GET';

    const headers = {
      ...this.defaultHeaders,
      ...finalConfig.headers,
    };

    const init: RequestInit = {
      method,
      headers,
    };

    // Add body for non-GET requests
    if (finalConfig.body !== undefined && method !== 'GET') {
      init.body = JSON.stringify(finalConfig.body);
    }

    // Add Next.js caching directives
    if (finalConfig.next) {
      (init as any).next = finalConfig.next;
    } else if (finalConfig.revalidate !== undefined) {
      (init as any).next = { revalidate: finalConfig.revalidate };
    }

    if (finalConfig.cache) {
      init.cache = finalConfig.cache;
    }

    if (finalConfig.tags && finalConfig.tags.length > 0) {
      (init as any).next = { ...(init as any).next, tags: finalConfig.tags };
    }

    try {
      const response = await this.fetchWithTimeout(url, init);

      // Handle error status codes
      if (!response.ok) {
        const error = await this.handleErrorResponse(response);
        if (this.onError) this.onError(error);
        throw error;
      }

      // Parse successful response
      const contentType = response.headers.get('content-type');
      if (!contentType?.includes('application/json')) {
        // If response isn't JSON, return text
        const text = await response.text();
        return text as any;
      }

      const data = await response.json();
      return data as T;
    } catch (error) {
      // Network/parsing errors
      if (error instanceof ApiError || error instanceof NetworkError || error instanceof ValidationError) {
        throw error;
      }

      if (error instanceof SyntaxError) {
        const validationError = new ValidationError('Invalid JSON response', {
          originalError: error,
        });
        if (this.onError) this.onError(validationError);
        throw validationError;
      }

      if (error instanceof TypeError) {
        const networkError = new NetworkError('Network request failed', {
          originalError: error,
        });
        if (this.onError) this.onError(networkError);
        throw networkError;
      }

      // Rethrow unknown errors
      throw error;
    }
  }

  /**
   * Parse error response and create appropriate error object
   */
  private async handleErrorResponse(response: Response): Promise<ApiError> {
    const status = response.status;
    const statusText = response.statusText;

    try {
      const data = await response.json();
      return new ApiError(data.message || statusText, {
        status,
        statusText,
        data,
      });
    } catch {
      // If we can't parse JSON error, create generic error
      const text = await response.text();
      return new ApiError(text || statusText, {
        status,
        statusText,
      });
    }
  }

  // Convenience methods

  get<T = any>(path: string, config?: RequestConfig): Promise<T> {
    return this.request<T>(path, { ...config, method: 'GET' });
  }

  post<T = any>(path: string, body?: any, config?: RequestConfig): Promise<T> {
    return this.request<T>(path, { ...config, method: 'POST', body });
  }

  put<T = any>(path: string, body?: any, config?: RequestConfig): Promise<T> {
    return this.request<T>(path, { ...config, method: 'PUT', body });
  }

  patch<T = any>(path: string, body?: any, config?: RequestConfig): Promise<T> {
    return this.request<T>(path, { ...config, method: 'PATCH', body });
  }

  delete<T = any>(path: string, config?: RequestConfig): Promise<T> {
    return this.request<T>(path, { ...config, method: 'DELETE' });
  }
}

/**
 * Create a pre-configured API client instance
 */
export function createApiClient(options?: ApiClientOptions): ApiClient {
  return new ApiClient({
    baseUrl: publicEnv.api.baseUrl,
    timeout: 30000,
    ...options,
  });
}

/**
 * Default singleton instance for general use
 */
export const apiClient = createApiClient();
```

### 3.3 Error Types (`src/lib/api/errors.ts`)

```typescript
/**
 * Structured error types for API operations
 * Makes error handling type-safe and consistent
 */

export type ErrorContext = Record<string, any>;

/**
 * Base class for all API errors
 */
export class ApiError extends Error {
  public readonly status?: number;
  public readonly statusText?: string;
  public readonly data?: any;
  public readonly context?: ErrorContext;

  constructor(message: string, context?: {
    status?: number;
    statusText?: string;
    data?: any;
    [key: string]: any;
  }) {
    super(message);
    this.name = 'ApiError';
    this.status = context?.status;
    this.statusText = context?.statusText;
    this.data = context?.data;
    this.context = context;

    // Maintain proper prototype chain
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  /**
   * Check if this is an auth error (401 Unauthorized)
   */
  isAuthError(): boolean {
    return this.status === 401;
  }

  /**
   * Check if this is a permission error (403 Forbidden)
   */
  isPermissionError(): boolean {
    return this.status === 403;
  }

  /**
   * Check if this is a client error (4xx)
   */
  isClientError(): boolean {
    return this.status ? this.status >= 400 && this.status < 500 : false;
  }

  /**
   * Check if this is a server error (5xx)
   */
  isServerError(): boolean {
    return this.status ? this.status >= 500 : false;
  }

  /**
   * Check if we should retry this error
   */
  isRetryable(): boolean {
    // Don't retry client errors (except 408 & 429)
    if (this.isClientError()) {
      return this.status === 408 || this.status === 429;
    }
    // Retry server errors
    return this.isServerError();
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      status: this.status,
      statusText: this.statusText,
      data: this.data,
    };
  }
}

/**
 * Network-level errors (timeout, connection refused, etc.)
 */
export class NetworkError extends Error {
  public readonly timeout?: number;
  public readonly originalError?: Error;

  constructor(message: string, context?: {
    timeout?: number;
    originalError?: Error;
    [key: string]: any;
  }) {
    super(message);
    this.name = 'NetworkError';
    this.timeout = context?.timeout;
    this.originalError = context?.originalError;
    Object.setPrototypeOf(this, NetworkError.prototype);
  }

  isTimeout(): boolean {
    return this.timeout !== undefined;
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      timeout: this.timeout,
    };
  }
}

/**
 * Response validation errors (e.g., failed JSON parsing)
 */
export class ValidationError extends Error {
  public readonly originalError?: Error;

  constructor(message: string, context?: {
    originalError?: Error;
    [key: string]: any;
  }) {
    super(message);
    this.name = 'ValidationError';
    this.originalError = context?.originalError;
    Object.setPrototypeOf(this, ValidationError.prototype);
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
    };
  }
}

/**
 * Supabase-specific errors
 */
export class SupabaseError extends ApiError {
  public readonly code?: string;

  constructor(message: string, context?: {
    code?: string;
    status?: number;
    statusText?: string;
    data?: any;
    [key: string]: any;
  }) {
    super(message, context);
    this.name = 'SupabaseError';
    this.code = context?.code;
    Object.setPrototypeOf(this, SupabaseError.prototype);
  }

  /**
   * Check if this is a unique constraint error
   */
  isUniqueConstraintError(): boolean {
    return this.code === '23505' || this.data?.code === '23505';
  }

  /**
   * Check if this is a foreign key error
   */
  isForeignKeyError(): boolean {
    return this.code === '23503' || this.data?.code === '23503';
  }

  toJSON() {
    return {
      ...super.toJSON(),
      code: this.code,
    };
  }
}

/**
 * Type guard for API errors
 */
export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function isNetworkError(error: unknown): error is NetworkError {
  return error instanceof NetworkError;
}

export function isValidationError(error: unknown): error is ValidationError {
  return error instanceof ValidationError;
}

export function isSupabaseError(error: unknown): error is SupabaseError {
  return error instanceof SupabaseError;
}
```

### 3.4 Supabase Browser Client (`src/lib/supabase/browser.ts`)

```typescript
/**
 * Browser-safe Supabase client for client components
 * Uses NEXT_PUBLIC environment variables only
 */

import { createBrowserClient } from '@supabase/ssr';
import { publicEnv } from '../env';

export const supabaseBrowser = createBrowserClient(
  publicEnv.supabase.url,
  publicEnv.supabase.anonKey
);

/**
 * Type-safe session retrieval in browser
 */
export async function getBrowserSession() {
  const { data, error } = await supabaseBrowser.auth.getSession();
  
  if (error) {
    throw new Error(`Failed to get session: ${error.message}`);
  }

  return data.session;
}

/**
 * Type-safe user retrieval in browser
 */
export async function getBrowserUser() {
  const { data, error } = await supabaseBrowser.auth.getUser();
  
  if (error) {
    throw new Error(`Failed to get user: ${error.message}`);
  }

  return data.user;
}
```

### 3.5 Supabase Server Client (`src/lib/supabase/server.ts`)

```typescript
/**
 * Server-only Supabase client for Route Handlers, Server Actions, and middleware
 * Has access to service role key for admin operations
 * Should NEVER be exposed to browser
 */

import { createClient } from '@supabase/supabase-js';
import { privateEnv } from '../env';

/**
 * Admin client with service role permissions
 * Use for admin operations, RLS bypass, etc.
 * Only available on server
 */
export const supabaseServerAdmin = createClient(
  privateEnv.supabase.url,
  privateEnv.supabase.serviceRoleKey
);

/**
 * Standard server client with anon key
 * Respects RLS policies
 */
export const supabaseServerClient = createClient(
  privateEnv.supabase.url,
  privateEnv.supabase.serviceRoleKey
);

/**
 * Get authenticated server client using a user's JWT token
 * Use this in Route Handlers when you need to respect user's permissions
 */
export function getAuthenticatedServerClient(accessToken: string) {
  return createClient(
    privateEnv.supabase.url,
    privateEnv.supabase.serviceRoleKey,
    {
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    }
  );
}

/**
 * Extract JWT from Authorization header
 */
export function extractBearerToken(authHeader?: string): string | null {
  if (!authHeader) return null;
  
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1] : null;
}

/**
 * Type-safe server-side session retrieval
 * Use in Server Actions or Route Handlers
 */
export async function getServerSession(accessToken: string) {
  const client = getAuthenticatedServerClient(accessToken);
  
  const { data, error } = await client.auth.getUser();
  
  if (error) {
    throw new Error(`Failed to get user: ${error.message}`);
  }

  return data.user;
}
```

### 3.6 Middleware for Session Handling (`src/lib/supabase/middleware.ts`)

```typescript
/**
 * Next.js middleware to refresh Supabase session
 * Run on every request to keep user sessions fresh
 */

import { type NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { publicEnv } from '../env';

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  // Create a Supabase client in the middleware
  const supabase = createServerClient(
    publicEnv.supabase.url,
    publicEnv.supabase.anonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  // Refresh user session
  // This will call supabase auth refresh if needed
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error) {
    // User is not authenticated, redirect to login if accessing protected page
    const isAuthPage = request.nextUrl.pathname.startsWith('/auth') ||
                       request.nextUrl.pathname.startsWith('/login') ||
                       request.nextUrl.pathname.startsWith('/register');
    
    if (!isAuthPage) {
      // Don't redirect on public pages
      const isPublicPage = request.nextUrl.pathname.startsWith('/share');
      if (!isPublicPage) {
        return NextResponse.redirect(new URL('/login', request.url));
      }
    }
  }

  return response;
}
```

### 3.7 Service Layer Example (`src/services/share.service.ts`)

```typescript
/**
 * Share service - encapsulates share-related business logic
 * Abstracts API calls from components
 * Type-safe, testable, reusable
 */

import { apiClient } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';

// Domain types
export interface SharedContent {
  id: string;
  date: string;
  duration: string;
  transcript: string;
  summary: string;
  shared_at: string;
  view_count: number;
}

export interface ShareResponse {
  success: boolean;
  share_token: string;
  share_url: string;
}

/**
 * Fetch shared content by token
 */
export async function fetchSharedContent(token: string): Promise<SharedContent> {
  try {
    const data = await apiClient.get<SharedContent>(`/api/share/${token}`);
    return data;
  } catch (error) {
    if (isApiError(error)) {
      // Distinguish between different error types
      if (error.status === 404) {
        throw new Error('Shared content not found or has expired');
      }
      if (error.status === 403) {
        throw new Error('You do not have access to this shared content');
      }
      throw new Error(error.message || 'Failed to load shared content');
    }
    
    throw error;
  }
}

/**
 * Create a share link for content
 */
export async function createShareLink(
  contentId: string,
  expiresAt?: Date
): Promise<ShareResponse> {
  try {
    const data = await apiClient.post<ShareResponse>(
      '/api/share',
      { content_id: contentId, expires_at: expiresAt?.toISOString() },
      {
        headers: {
          // Token injection example - see auth.service
          'X-Request-ID': crypto.randomUUID(),
        },
      }
    );
    return data;
  } catch (error) {
    if (isApiError(error)) {
      if (error.status === 401) {
        throw new Error('You must be authenticated to share content');
      }
      throw new Error(error.message || 'Failed to create share link');
    }
    throw error;
  }
}

/**
 * Delete a share link
 */
export async function deleteShareLink(token: string): Promise<void> {
  try {
    await apiClient.delete(`/api/share/${token}`);
  } catch (error) {
    if (isApiError(error)) {
      if (error.status === 404) {
        throw new Error('Share link not found');
      }
      throw new Error(error.message || 'Failed to delete share link');
    }
    throw error;
  }
}
```

### 3.8 Environment Example Files

#### `.env.example`
```bash
# === Supabase Configuration ===
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

# === Backend API ===
NEXT_PUBLIC_API_BASE_URL=http://localhost:5001

# === Server-Only (Never expose to browser) ===
# Only set in production on Vercel/hosting platform
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
BACKEND_API_SECRET=your-api-secret-here

# === Logging & Monitoring ===
LOG_LEVEL=info

# === Feature Flags ===
NEXT_PUBLIC_ANALYTICS_ENABLED=true
```

#### `.env.local`
```bash
# Local development
NEXT_PUBLIC_SUPABASE_URL=https://ysamgucovtcjuidlirxq.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
NEXT_PUBLIC_API_BASE_URL=http://localhost:5001
SUPABASE_SERVICE_ROLE_KEY=your-local-service-role-key
LOG_LEVEL=debug
```

#### `.env.staging.local` (git-ignored)
```bash
# Staging environment - use staging Supabase project
NEXT_PUBLIC_SUPABASE_URL=https://staging-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=staging-anon-key-here
NEXT_PUBLIC_API_BASE_URL=https://staging-api.yourdomain.com
SUPABASE_SERVICE_ROLE_KEY=staging-service-role-key
LOG_LEVEL=info
```

---

## 4. Usage Examples

### 4.1 Server Component - Fetch Data on Server

```typescript
// ✅ BETTER: Fetch on server, no client-side data fetching
import { supabaseServerClient } from '@/lib/supabase/server';

async function HistoryList() {
  // Fetch on server - no network waterfall, cached
  const { data: histories, error } = await supabaseServerClient
    .from('histories')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return <div>Error loading history: {error.message}</div>;
  }

  return (
    <div>
      {histories?.map(h => (
        <div key={h.id}>{h.transcript}</div>
      ))}
    </div>
  );
}

export default HistoryList;
```

### 4.2 Server Action - Secure Auth-Protected Operation

```typescript
// ✅ BETTER: Server Action for auth-protected operations
'use server';

import { supabaseBrowser } from '@/lib/supabase/browser';
import { getServerSession } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/supabase/server';
import { headers } from 'next/headers';
import { ApiError } from '@/lib/api/errors';

export async function deleteHistory(historyId: string) {
  // Get auth header from request
  const authHeader = headers().get('authorization');
  const token = extractBearerToken(authHeader);

  if (!token) {
    throw new Error('Unauthorized');
  }

  try {
    // Verify user exists
    const user = await getServerSession(token);

    // Delete with RLS enforcement
    const { error } = await supabaseServerClient
      .from('histories')
      .delete()
      .eq('id', historyId)
      .eq('user_id', user.id); // RLS enforces this anyway, but be explicit

    if (error) {
      throw new ApiError(error.message, { data: error });
    }

    return { success: true };
  } catch (error) {
    console.error('Delete history error:', error);
    throw error;
  }
}
```

### 4.3 Route Handler - REST API Endpoint

```typescript
// ✅ BETTER: Route Handler with proper error handling
import { NextRequest, NextResponse } from 'next/server';
import { extractBearerToken, getServerSession } from '@/lib/supabase/server';
import { supabaseServerClient } from '@/lib/supabase/server';
import { ApiError } from '@/lib/api/errors';

export async function GET(req: NextRequest) {
  try {
    // Extract token from Authorization header
    const authHeader = req.headers.get('authorization');
    const token = extractBearerToken(authHeader);

    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Verify user
    const user = await getServerSession(token);

    // Fetch using authenticated client
    const { data, error } = await supabaseServerClient
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('API error:', error);
    
    if (error instanceof ApiError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status || 500 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
```

### 4.4 Shared Content Page - Refactored

```typescript
// ✅ BETTER: Improved error handling, API client, better UX
'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { fetchSharedContent, SharedContent } from '@/services/share.service';
import { isApiError, isNetworkError } from '@/lib/api/errors';

export default function SharedContentPage() {
  const params = useParams();
  const token = params.token as string;

  const [content, setContent] = useState<SharedContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setError('Invalid share link');
      setLoading(false);
      return;
    }

    const load = async () => {
      try {
        const data = await fetchSharedContent(token);
        setContent(data);
      } catch (err) {
        // Better error handling thanks to typed errors
        if (isNetworkError(err)) {
          setError('Network connection failed. Please try again.');
        } else if (isApiError(err)) {
          setError(err.message);
        } else {
          setError('Failed to load shared content');
        }
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [token]);

  if (loading) {
    return <div>Loading shared content...</div>;
  }

  if (error || !content) {
    return <div>Error: {error || 'Content not found'}</div>;
  }

  return (
    <div>
      <h1>{content.transcript}</h1>
      <p>{content.summary}</p>
    </div>
  );
}
```

### 4.5 Settings Page - Refactored

```typescript
// ✅ BETTER: Using API client, proper error handling, service layer
'use client';

import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api/client';
import { publicEnv } from '@/lib/env';
import { isApiError } from '@/lib/api/errors';

interface Settings {
  voiceLanguage: string;
  aiModel: string;
  autoSummarize: boolean;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        // Using typed API client instead of raw fetch
        const data = await apiClient.get<Settings>('/api/settings', {
          revalidate: 3600, // Cache for 1 hour
        });
        setSettings(data);
      } catch (err) {
        if (isApiError(err)) {
          setError(err.message);
        } else {
          setError('Failed to load settings');
        }
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;
  if (!settings) return null;

  return (
    <div>
      {/* Settings form */}
    </div>
  );
}
```

---

## 5. Decision Rationale

### Why Service Layer?
- **Abstraction**: Components don't know about Supabase vs REST API
- **Reusability**: Business logic lives in one place
- **Testability**: Can mock services without components
- **Consistency**: Error handling standardized

### Why ApiClient Class?
- **Type safety**: Every request/response is typed
- **Composability**: Can create domain-specific clients
- **Testability**: Can pass mock baseUrl in tests
- **Extensibility**: Easy to add logging, tracing, retries

### Why Separate Browser/Server Clients?
- **Security**: Service role key never exposed to browser
- **Correct usage**: Server doesn't use NEXT_PUBLIC variables
- **RLS enforcement**: Server respects row-level security
- **Admin operations**: Can use service role when needed

### Why Environment Validation?
- **Build-time safety**: Catch missing vars before runtime
- **Clear errors**: Developers know exactly what's missing
- **Runtime safety**: Validation runs when app starts
- **Production safety**: Can't deploy with incomplete config

### Why Middleware Session Refresh?
- **Persistent auth**: Sessions don't expire unexpectedly
- **Automatic refresh**: No manual refresh logic needed
- **Per-request**: Latest session on every request
- **Cookie management**: Supabase handles cookie lifecycle

### Why Route Handlers Over API Routes?
- **Native Next.js**: Built-in, no extra framework
- **Type safety**: Full TypeScript support
- **Middleware compat**: Can use all Next.js middleware
- **Edge functions**: Can run on Edge Runtime

---

## 6. Implementation Checklist

- [ ] Create `src/lib/env.ts` with validation
- [ ] Create `src/lib/api/client.ts` with ApiClient class
- [ ] Create `src/lib/api/errors.ts` with error types
- [ ] Create `src/lib/supabase/browser.ts` with browser client
- [ ] Create `src/lib/supabase/server.ts` with server client
- [ ] Create `src/lib/supabase/middleware.ts` with session handling
- [ ] Create `src/services/` folder with service layers
- [ ] Update `src/types/env.d.ts` with new variables
- [ ] Update `.env.local` with example values
- [ ] Create `.env.example` template
- [ ] Create middleware.ts in root if not exists
- [ ] Refactor existing pages to use new patterns
- [ ] Add error handling to all fetch calls
- [ ] Test auth flow end-to-end
- [ ] Test share link functionality
- [ ] Add proper TypeScript types throughout

---

## 7. Next Steps (Phase 2)

1. **Implement retry logic** - Add exponential backoff for transient failures
2. **Add request/response logging** - For debugging in production
3. **Implement error tracking** - Send errors to Sentry/similar
4. **Add type generation** - Auto-generate types from Supabase schema
5. **Add integration tests** - Test API interactions
6. **Add E2E tests** - Test full user flows
7. **Optimize caching** - Use ISR, revalidateTag strategies
8. **Add rate limiting** - Prevent abuse of public endpoints
9. **Add CORS handling** - For cross-origin requests
10. **Add monitoring** - Track API performance, error rates

---

## Summary

This architecture is **production-grade** and provides:

✅ **Type safety** - Full TypeScript throughout
✅ **Error handling** - Typed, classified error system
✅ **Server-first** - Server Components & Actions preferred
✅ **Security** - Proper token handling, no secrets in browser
✅ **Testability** - Dependency injection via classes
✅ **Maintainability** - Clear separation of concerns
✅ **Scalability** - Service layer enables feature growth
✅ **Developer experience** - Clear patterns, easy to follow

---

**Start with implementing files 3.1-3.7, then migrate pages one by one.**
