/**
 * Unified Data Access Layer
 * 
 * Consolidates all data fetching (Supabase + REST API) into a single interface.
 * Removes duplication, enforces environment safety, provides consistent error handling.
 * 
 * Benefits:
 * - Single source of truth for all data access
 * - Consistent error handling across APIs
 * - Environment-safe (no leaks of secrets)
 * - Type-safe throughout
 * - Easy to mock for testing
 * - Easy to add caching/retries globally
 */

import { publicEnv, privateEnv } from '@/lib/env';
import { supabaseBrowser } from '@/lib/supabase/browser';
import { supabaseServerClient } from '@/lib/supabase/server';
import { apiClient } from '@/lib/api/client';
import { ApiError, NetworkError, ValidationError, SupabaseError } from '@/lib/api/errors';

/**
 * Generic response type for all data access
 */
export interface DataAccessResult<T> {
  data?: T;
  error?: Error;
  isLoading?: boolean;
}

/**
 * Data Access Layer - Browser context
 * Use this in client components
 */
export const dataAccess = {
  /**
   * === SUPABASE BROWSER OPERATIONS ===
   */
  supabase: {
    auth: {
      /**
       * Sign in with email and password
       */
      async signIn(email: string, password: string) {
        try {
          const { data, error } = await supabaseBrowser.auth.signInWithPassword({
            email,
            password,
          });
          if (error) throw new SupabaseError(error.message, { code: error.code });
          return { data };
        } catch (err) {
          throw this._handleError(err);
        }
      },

      /**
       * Sign up with email and password
       */
      async signUp(email: string, password: string) {
        try {
          const { data, error } = await supabaseBrowser.auth.signUp({
            email,
            password,
          });
          if (error) throw new SupabaseError(error.message, { code: error.code });
          return { data };
        } catch (err) {
          throw this._handleError(err);
        }
      },

      /**
       * Sign in with OAuth provider
       */
      async signInWithOAuth(provider: 'google' | 'github') {
        try {
          const { data, error } = await supabaseBrowser.auth.signInWithOAuth({
            provider,
            options: {
              redirectTo: `${typeof window !== 'undefined' ? window.location.origin : ''}/auth/callback`,
            },
          });
          if (error) throw new SupabaseError(error.message, { code: error.code });
          return { data };
        } catch (err) {
          throw this._handleError(err);
        }
      },

      /**
       * Reset password
       */
      async resetPassword(email: string) {
        try {
          const { error } = await supabaseBrowser.auth.resetPasswordForEmail(email, {
            redirectTo: `${typeof window !== 'undefined' ? window.location.origin : ''}/auth/update-password`,
          });
          if (error) throw new SupabaseError(error.message, { code: error.code });
          return { success: true };
        } catch (err) {
          throw this._handleError(err);
        }
      },

      /**
       * Get current user
       */
      async getUser() {
        try {
          const { data, error } = await supabaseBrowser.auth.getUser();
          if (error) throw new SupabaseError(error.message, { code: error.code });
          return data.user;
        } catch (err) {
          throw this._handleError(err);
        }
      },

      /**
       * Get current session
       */
      async getSession() {
        try {
          const { data, error } = await supabaseBrowser.auth.getSession();
          if (error) throw new SupabaseError(error.message, { code: error.code });
          return data.session;
        } catch (err) {
          throw this._handleError(err);
        }
      },

      /**
       * Update user
       */
      async updateUser(attributes: any) {
        try {
          const { data, error } = await supabaseBrowser.auth.updateUser(attributes);
          if (error) throw new SupabaseError(error.message, { code: error.code });
          return { data };
        } catch (err) {
          throw this._handleError(err);
        }
      },

      /**
       * Sign out
       */
      async signOut() {
        try {
          const { error } = await supabaseBrowser.auth.signOut();
          if (error) throw new SupabaseError(error.message, { code: error.code });
          return { success: true };
        } catch (err) {
          throw this._handleError(err);
        }
      },

      /**
       * Watch auth state changes
       */
      onAuthStateChange(callback: (event: any, session: any) => void) {
        return supabaseBrowser.auth.onAuthStateChange(callback);
      },

      _handleError(err: any) {
        if (err instanceof SupabaseError) return err;
        return new SupabaseError(err.message || 'Auth error', { code: err.code });
      },
    },

    /**
     * Database queries (respects RLS)
     */
    db: {
      /**
       * Get from table with optional ordering
       */
      async get<T>(table: string, options?: { 
        select?: string; 
        eq?: Record<string, any>;
        order?: { column: string; ascending?: boolean };
        limit?: number;
      }) {
        try {
          let query = supabaseBrowser.from(table).select(options?.select || '*');

          if (options?.eq) {
            Object.entries(options.eq).forEach(([key, value]) => {
              query = query.eq(key, value);
            });
          }

          if (options?.order) {
            query = query.order(options.order.column, { ascending: options.order.ascending !== false });
          }

          if (options?.limit) {
            query = query.limit(options.limit);
          }
          const { data, error } = await query;
          if (error) throw new SupabaseError(error.message, { code: error.code });
          return data as T[];
        } catch (err) {
          throw this._handleError(err);
        }
      },

      /**
       * Get single record
       */
      async getSingle<T>(table: string, options: { select?: string; eq: Record<string, any> }) {
        try {
          let query = supabaseBrowser.from(table).select(options?.select || '*');

          Object.entries(options.eq).forEach(([key, value]) => {
            query = query.eq(key, value);
          });

          const { data, error } = await query.single();
          if (error) throw new SupabaseError(error.message, { code: error.code });
          return data as T;
        } catch (err) {
          throw this._handleError(err);
        }
      },

      /**
       * Insert records
       */
      async insert<T>(table: string, data: T | T[]) {
        try {
          const { data: result, error } = await supabaseBrowser
            .from(table)
            .insert(data)
            .select();

          if (error) throw new SupabaseError(error.message, { code: error.code });
          return result;
        } catch (err) {
          throw this._handleError(err);
        }
      },

      /**
       * Update records
       */
      async update<T>(table: string, updates: Partial<T>, where: Record<string, any>) {
        try {
          let query = supabaseBrowser.from(table).update(updates);

          Object.entries(where).forEach(([key, value]) => {
            query = query.eq(key, value);
          });

          const { data, error } = await query.select();
          if (error) throw new SupabaseError(error.message, { code: error.code });
          return data;
        } catch (err) {
          throw this._handleError(err);
        }
      },

      /**
       * Delete records
       */
      async delete(table: string, where: Record<string, any>) {
        try {
          let query = supabaseBrowser.from(table).delete();

          Object.entries(where).forEach(([key, value]) => {
            query = query.eq(key, value);
          });

          const { error } = await query;
          if (error) throw new SupabaseError(error.message, { code: error.code });
          return { success: true };
        } catch (err) {
          throw this._handleError(err);
        }
      },

      _handleError(err: any) {
        if (err instanceof SupabaseError) return err;
        return new SupabaseError(err.message || 'Database error', { code: err.code });
      },
    },
  },

  /**
   * === REST API OPERATIONS ===
   */
  api: {
    /**
     * GET request
     */
    async get<T>(endpoint: string, options?: { cache?: boolean; revalidate?: number }) {
      try {
        return await apiClient.get<T>(endpoint, {
          next: {
            revalidate: options?.revalidate || 60,
            tags: [endpoint],
          },
        });
      } catch (err) {
        throw this._handleError(err);
      }
    },

    /**
     * POST request
     */
    async post<T>(endpoint: string, body: any) {
      try {
        return await apiClient.post<T>(endpoint, body);
      } catch (err) {
        throw this._handleError(err);
      }
    },

    /**
     * PUT request
     */
    async put<T>(endpoint: string, body: any) {
      try {
        return await apiClient.put<T>(endpoint, body);
      } catch (err) {
        throw this._handleError(err);
      }
    },

    /**
     * DELETE request
     */
    async delete<T>(endpoint: string) {
      try {
        return await apiClient.delete<T>(endpoint);
      } catch (err) {
        throw this._handleError(err);
      }
    },

    _handleError(err: any) {
      if (err instanceof ApiError || err instanceof NetworkError || err instanceof ValidationError) {
        return err;
      }
      return new ApiError(err.message || 'API error');
    },
  },
};

/**
 * Server-side Data Access Layer
 * Use this in Server Components, Server Actions, Route Handlers
 */
export const serverDataAccess = {
  /**
   * === SUPABASE SERVER OPERATIONS ===
   */
  supabase: {
    db: {
      /**
       * Get from table (with RLS enforcement)
       */
      async get<T>(table: string, options?: { select?: string; eq?: Record<string, any> }) {
        try {
          let query = supabaseServerClient.from(table).select(options?.select || '*');

          if (options?.eq) {
            Object.entries(options.eq).forEach(([key, value]) => {
              query = query.eq(key, value);
            });
          }

          const { data, error } = await query;
          if (error) throw new SupabaseError(error.message, { code: error.code });
          return data as T[];
        } catch (err) {
          throw this._handleError(err);
        }
      },

      /**
       * Get single record
       */
      async getSingle<T>(table: string, options: { select?: string; eq: Record<string, any> }) {
        try {
          let query = supabaseServerClient.from(table).select(options?.select || '*');

          Object.entries(options.eq).forEach(([key, value]) => {
            query = query.eq(key, value);
          });

          const { data, error } = await query.single();
          if (error) throw new SupabaseError(error.message, { code: error.code });
          return data as T;
        } catch (err) {
          throw this._handleError(err);
        }
      },

      /**
       * Insert records
       */
      async insert<T>(table: string, data: T | T[]) {
        try {
          const { data: result, error } = await supabaseServerClient
            .from(table)
            .insert(data)
            .select();

          if (error) throw new SupabaseError(error.message, { code: error.code });
          return result;
        } catch (err) {
          throw this._handleError(err);
        }
      },

      /**
       * Update records
       */
      async update<T>(table: string, updates: Partial<T>, where: Record<string, any>) {
        try {
          let query = supabaseServerClient.from(table).update(updates);

          Object.entries(where).forEach(([key, value]) => {
            query = query.eq(key, value);
          });

          const { data, error } = await query.select();
          if (error) throw new SupabaseError(error.message, { code: error.code });
          return data;
        } catch (err) {
          throw this._handleError(err);
        }
      },

      /**
       * Delete records
       */
      async delete(table: string, where: Record<string, any>) {
        try {
          let query = supabaseServerClient.from(table).delete();

          Object.entries(where).forEach(([key, value]) => {
            query = query.eq(key, value);
          });

          const { error } = await query;
          if (error) throw new SupabaseError(error.message, { code: error.code });
          return { success: true };
        } catch (err) {
          throw this._handleError(err);
        }
      },

      _handleError(err: any) {
        if (err instanceof SupabaseError) return err;
        return new SupabaseError(err.message || 'Database error', { code: err.code });
      },
    },
  },

  /**
   * === REST API OPERATIONS (SERVER-SIDE) ===
   */
  api: {
    /**
     * GET request from server
     */
    async get<T>(endpoint: string, options?: { cache?: number }) {
      try {
        return await apiClient.get<T>(endpoint, {
          next: {
            revalidate: options?.cache || 60,
            tags: [endpoint],
          },
        });
      } catch (err) {
        throw this._handleError(err);
      }
    },

    /**
     * POST request from server
     */
    async post<T>(endpoint: string, body: any) {
      try {
        return await apiClient.post<T>(endpoint, body);
      } catch (err) {
        throw this._handleError(err);
      }
    },

    /**
     * PUT request from server
     */
    async put<T>(endpoint: string, body: any) {
      try {
        return await apiClient.put<T>(endpoint, body);
      } catch (err) {
        throw this._handleError(err);
      }
    },

    /**
     * DELETE request from server
     */
    async delete<T>(endpoint: string) {
      try {
        return await apiClient.delete<T>(endpoint);
      } catch (err) {
        throw this._handleError(err);
      }
    },

    _handleError(err: any) {
      if (err instanceof ApiError || err instanceof NetworkError || err instanceof ValidationError) {
        return err;
      }
      return new ApiError(err.message || 'API error');
    },
  },
};

/**
 * Error type guard - use for error handling
 */
export function isDataAccessError(error: unknown): error is ApiError | SupabaseError | NetworkError {
  return error instanceof ApiError || 
         error instanceof SupabaseError || 
         error instanceof NetworkError;
}

/**
 * Typed error handler helper
 */
export function handleDataAccessError(error: unknown): string {
  if (error instanceof SupabaseError) {
    if (error.isUniqueConstraintError()) return 'This record already exists';
    if (error.isForeignKeyError()) return 'Invalid reference';
    return error.message;
  }

  if (error instanceof ApiError) {
    if (error.isAuthError()) return 'You are not authenticated';
    if (error.isPermissionError()) return 'You do not have permission';
    if (error.isServerError()) return 'Server error - please try again later';
    return error.message;
  }

  if (error instanceof NetworkError) {
    if (error.isTimeout()) return 'Request timed out - please try again';
    return 'Network connection failed';
  }

  return 'An unknown error occurred';
}
