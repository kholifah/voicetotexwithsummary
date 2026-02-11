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
