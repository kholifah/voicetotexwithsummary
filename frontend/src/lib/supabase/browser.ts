/**
 * Browser-safe Supabase client for client components
 * Uses NEXT_PUBLIC environment variables only
 * 
 * IMPORTANT: Uses proper singleton pattern to prevent multiple GoTrueClient instances
 * The client is created once on module load and reused for all subsequent calls
 */

import { createBrowserClient } from '@supabase/ssr';
import { publicEnv } from '../env';

// Singleton - created once on module load
const supabaseBrowserInstance = createBrowserClient(
  publicEnv.supabase.url,
  publicEnv.supabase.anonKey
);

// Direct export - not a Proxy, just the actual client
export const supabaseBrowser = supabaseBrowserInstance;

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
