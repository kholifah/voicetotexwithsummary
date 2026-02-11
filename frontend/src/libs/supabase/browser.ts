/**
 * Browser-safe Supabase client for client components
 * Uses NEXT_PUBLIC environment variables only
 * 
 * IMPORTANT: Uses lazy singleton pattern to prevent multiple GoTrueClient instances
 * The client is only created once, even if this module is imported multiple times
 */

import { createBrowserClient } from '@supabase/ssr';
import { publicEnv } from '../../lib/env';

let _supabaseBrowserInstance: ReturnType<typeof createBrowserClient> | null = null;

function getSupabaseBrowser() {
  if (!_supabaseBrowserInstance) {
    _supabaseBrowserInstance = createBrowserClient(
      publicEnv.supabase.url,
      publicEnv.supabase.anonKey
    );
  }
  return _supabaseBrowserInstance;
}

// Lazy singleton - the client is created on first access, not on module load
export const supabaseBrowser = new Proxy({} as any, {
  get(_target, prop) {
    return getSupabaseBrowser()[prop as keyof ReturnType<typeof createBrowserClient>];
  },
});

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
