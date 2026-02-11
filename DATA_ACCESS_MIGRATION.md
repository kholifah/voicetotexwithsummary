/**
 * DATA ACCESS LAYER MIGRATION GUIDE
 * 
 * This guide shows how to migrate from scattered Fetch API + Supabase calls
 * to a unified, consistent data-access layer.
 */

// ============================================================================
// MIGRATION: Authentication
// ============================================================================

/**
 * BEFORE: Direct Supabase in component
 */
// src/app/login/page.tsx
// "use client";
// import { useState } from "react";
// import { supabaseBrowser } from "@/app/lib/supabaseClient";
//
// export default function LoginPage() {
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [error, setError] = useState<string | null>(null);
//
//   const onSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     const { error } = await supabaseBrowser.auth.signInWithPassword({ 
//       email, 
//       password 
//     });
//     if (error) {
//       setError(error.message);
//     }
//   };
// }

/**
 * AFTER: Using unified data access layer
 */
// src/app/login/page.tsx
// "use client";
// import { useState } from "react";
// import { dataAccess, handleDataAccessError } from "@/lib/data-access";
//
// export default function LoginPage() {
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [error, setError] = useState<string | null>(null);
//
//   const onSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     try {
//       await dataAccess.supabase.auth.signIn(email, password);
//       // Success - redirect handled elsewhere
//     } catch (err) {
//       setError(handleDataAccessError(err));
//     }
//   };
// }

// ============================================================================
// MIGRATION: Database Operations
// ============================================================================

/**
 * BEFORE: Direct Supabase queries
 */
// src/hooks/useVoiceEngine.ts
// const { data } = await supabase.auth.getUser();
// const { error } = await supabase.from("histories").insert([payload]);

/**
 * AFTER: Using unified data access
 */
// src/hooks/useVoiceEngine.ts (or better: in Server Action)
// const user = await dataAccess.supabase.auth.getUser();
// await dataAccess.supabase.db.insert('histories', payload);

// ============================================================================
// MIGRATION: REST API Calls
// ============================================================================

/**
 * BEFORE: Raw fetch calls with hardcoded URLs
 */
// src/app/settings/page.tsx
// const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:5001";
//
// const fetchMode = async () => {
//   const res = await fetch(`${API_BASE}/get_summary_mode`);
//   const data = await res.json();
//   setMode(data.mode);
// };

/**
 * AFTER: Using unified data access with env safety
 */
// src/app/settings/page.tsx
// const fetchMode = async () => {
//   try {
//     const data = await dataAccess.api.get('/get_summary_mode');
//     setMode(data.mode);
//   } catch (err) {
//     setError(handleDataAccessError(err));
//   }
// };

// ============================================================================
// MIGRATION: Shared Content (Share Links)
// ============================================================================

/**
 * BEFORE: Raw fetch in component
 */
// src/app/share/[token]/page.tsx
// useEffect(() => {
//   const fetchSharedContent = async () => {
//     try {
//       const response = await fetch(
//         `http://localhost:5001/api/share/${token}`
//       );
//       if (!response.ok) {
//         throw new Error('Failed to load');
//       }
//       const data = await response.json();
//       setContent(data);
//     } catch (err) {
//       setError(err.message);
//     }
//   };
//   fetchSharedContent();
// }, [token]);

/**
 * AFTER: Using unified data access
 */
// src/app/share/[token]/page.tsx
// useEffect(() => {
//   const load = async () => {
//     try {
//       const data = await dataAccess.api.get(`/api/share/${token}`);
//       setContent(data);
//     } catch (err) {
//       setError(handleDataAccessError(err));
//     }
//   };
//   load();
// }, [token]);

// ============================================================================
// MIGRATION: Server Components
// ============================================================================

/**
 * BEFORE: No unified interface
 */
// async function HistoryList() {
//   const { data, error } = await supabaseServerClient
//     .from('histories')
//     .select('*')
//     .order('created_at', { ascending: false });
//
//   if (error) return <div>Error</div>;
// }

/**
 * AFTER: Using server data access
 */
// async function HistoryList() {
//   try {
//     const data = await serverDataAccess.supabase.db.get('histories', {
//       select: '*',
//     });
//     // ... render
//   } catch (err) {
//     return <div>{handleDataAccessError(err)}</div>;
//   }
// }

// ============================================================================
// MIGRATION: Server Actions
// ============================================================================

/**
 * BEFORE: Manual error handling
 */
// 'use server';
// import { supabaseServerClient } from '@/lib/supabase/server';
//
// export async function deleteHistory(historyId: string) {
//   const { error } = await supabaseServerClient
//     .from('histories')
//     .delete()
//     .eq('id', historyId);
//
//   if (error) {
//     throw new Error(error.message);
//   }
// }

/**
 * AFTER: Using unified data access
 */
// 'use server';
// import { serverDataAccess } from '@/lib/data-access';
//
// export async function deleteHistory(historyId: string) {
//   try {
//     await serverDataAccess.supabase.db.delete('histories', { id: historyId });
//     return { success: true };
//   } catch (err) {
//     throw err;
//   }
// }

// ============================================================================
// MIGRATION: Route Handlers
// ============================================================================

/**
 * BEFORE: Direct Supabase calls
 */
// import { supabaseServerClient } from '@/lib/supabase/server';
//
// export async function GET(req: NextRequest) {
//   const { data, error } = await supabaseServerClient
//     .from('profiles')
//     .select('*')
//     .eq('id', userId)
//     .single();
//
//   if (error) {
//     return NextResponse.json({ error: error.message }, { status: 400 });
//   }
// }

/**
 * AFTER: Using unified data access
 */
// import { serverDataAccess, handleDataAccessError } from '@/lib/data-access';
//
// export async function GET(req: NextRequest) {
//   try {
//     const data = await serverDataAccess.supabase.db.getSingle('profiles', {
//       eq: { id: userId },
//     });
//     return NextResponse.json(data);
//   } catch (err) {
//     return NextResponse.json(
//       { error: handleDataAccessError(err) },
//       { status: 500 }
//     );
//   }
// }

// ============================================================================
// STEP-BY-STEP MIGRATION PLAN
// ============================================================================

/**
 * PHASE 1: Client Components (2-3 hours)
 * 
 * 1. Auth pages (login, register, settings)
 *    - Replace: supabaseBrowser.auth.* → dataAccess.supabase.auth.*
 * 
 * 2. Settings page
 *    - Replace: fetch(API_BASE) → dataAccess.api.get()
 *    - Remove: hardcoded API_BASE variable
 * 
 * 3. Share page
 *    - Replace: fetch('http://localhost:5001/...') → dataAccess.api.get()
 * 
 * 4. Onboarding page
 *    - Replace: supabaseBrowser.db.* → dataAccess.supabase.db.*
 */

/**
 * PHASE 2: Server Components (1-2 hours)
 * 
 * 1. Update any Server Components that fetch data
 *    - Replace: supabaseServerClient → serverDataAccess.supabase.db
 * 
 * 2. Update Server Actions
 *    - Replace: direct Supabase → serverDataAccess
 */

/**
 * PHASE 3: Route Handlers (1 hour)
 * 
 * 1. Update all Route Handlers
 *    - Replace: supabaseServerClient → serverDataAccess.supabase.db
 *    - Use: handleDataAccessError for consistent error messages
 */

/**
 * PHASE 4: Hooks & Services (1-2 hours)
 * 
 * 1. Update useVoiceEngine hook
 *    - Move Supabase calls to Server Action if possible
 *    - Or wrap in dataAccess layer
 * 
 * 2. Update service files
 *    - Use dataAccess in share.service.ts
 *    - Use dataAccess in settings.service.ts
 */

/**
 * PHASE 5: Cleanup (30 minutes)
 * 
 * 1. Remove old imports
 *    - Remove: supabaseBrowser direct imports
 *    - Remove: raw fetch calls
 *    - Remove: hardcoded URLs
 * 
 * 2. Update package.json if needed
 * 
 * 3. Test end-to-end
 */

// ============================================================================
// QUICK REFERENCE: What to Replace
// ============================================================================

/**
 * SUPABASE AUTH
 * OLD: supabaseBrowser.auth.signInWithPassword(...)
 * NEW: dataAccess.supabase.auth.signIn(...)
 * 
 * OLD: supabaseBrowser.auth.signUp(...)
 * NEW: dataAccess.supabase.auth.signUp(...)
 * 
 * OLD: supabaseBrowser.auth.signOut()
 * NEW: dataAccess.supabase.auth.signOut()
 * 
 * OLD: supabaseBrowser.auth.getUser()
 * NEW: dataAccess.supabase.auth.getUser()
 * 
 * OLD: supabaseBrowser.auth.getSession()
 * NEW: dataAccess.supabase.auth.getSession()
 * 
 * OLD: supabaseBrowser.auth.updateUser(...)
 * NEW: dataAccess.supabase.auth.updateUser(...)
 */

/**
 * SUPABASE DATABASE
 * OLD: supabaseBrowser.from('table').select(...)
 * NEW: dataAccess.supabase.db.get('table', { select: '...' })
 * 
 * OLD: supabaseBrowser.from('table').insert([data])
 * NEW: dataAccess.supabase.db.insert('table', data)
 * 
 * OLD: supabaseBrowser.from('table').update(data).eq('id', id)
 * NEW: dataAccess.supabase.db.update('table', data, { id })
 * 
 * OLD: supabaseBrowser.from('table').delete().eq('id', id)
 * NEW: dataAccess.supabase.db.delete('table', { id })
 */

/**
 * REST API
 * OLD: fetch(`${API_BASE}/endpoint`)
 * NEW: dataAccess.api.get('/endpoint')
 * 
 * OLD: fetch(`${API_BASE}/endpoint`, { method: 'POST', body: JSON.stringify(data) })
 * NEW: dataAccess.api.post('/endpoint', data)
 * 
 * OLD: fetch(`${API_BASE}/endpoint`, { method: 'PUT', body: JSON.stringify(data) })
 * NEW: dataAccess.api.put('/endpoint', data)
 * 
 * OLD: fetch(`${API_BASE}/endpoint`, { method: 'DELETE' })
 * NEW: dataAccess.api.delete('/endpoint')
 */

/**
 * ERROR HANDLING
 * OLD: catch (err: any) { setError(err.message) }
 * NEW: catch (err) { setError(handleDataAccessError(err)) }
 */

// ============================================================================
// TESTING CHECKLIST
// ============================================================================

/**
 * After each migration phase:
 * 
 * □ All pages load without errors
 * □ Auth flows work (login, register, logout)
 * □ Data fetches work (Supabase and REST API)
 * □ Errors show meaningful messages
 * □ No console errors
 * □ No TypeScript errors
 * □ No hardcoded URLs remain
 * □ .env variables are used correctly
 */

// ============================================================================
// FILES TO UPDATE (IN ORDER)
// ============================================================================

/**
 * Phase 1 files:
 * 1. frontend/src/app/login/page.tsx
 * 2. frontend/src/app/register/page.tsx
 * 3. frontend/src/app/settings/page.tsx
 * 4. frontend/src/app/share/[token]/page.tsx
 * 5. frontend/src/app/onboarding/role/page.tsx
 * 
 * Phase 2 files:
 * 6. Any Server Components (if they exist)
 * 
 * Phase 3 files:
 * 7. frontend/src/app/api/onboarding/profile/route.ts
 * 8. frontend/src/app/auth/callback/route.ts
 * 9. Any other route handlers
 * 
 * Phase 4 files:
 * 10. frontend/src/hooks/useVoiceEngine.ts
 * 11. frontend/src/services/share.service.ts
 * 12. frontend/src/services/settings.service.ts
 * 
 * Phase 5:
 * Clean up and test
 */
