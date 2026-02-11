# Implementation Guide - Next.js + Supabase Architecture

## Quick Start: 5-Step Implementation Plan

### Step 1: Install New Environment & Create Base Files (30 minutes)

```bash
cd frontend

# Create necessary directories
mkdir -p src/lib/api
mkdir -p src/lib/supabase
mkdir -p src/services
mkdir -p src/types
```

✅ **Files to create** (all done - see main ARCHITECTURE file for content):
- [x] `src/lib/env.ts`
- [x] `src/lib/api/errors.ts`
- [x] `src/lib/api/client.ts`
- [x] `src/lib/supabase/browser.ts`
- [x] `src/lib/supabase/server.ts`
- [x] `src/lib/supabase/middleware.ts` → moved to `middleware.ts`
- [x] `src/services/share.service.ts`
- [x] `src/services/settings.service.ts`
- [x] `src/types/api.ts`
- [x] Update `src/types/env.d.ts`
- [x] `.env.example`
- [x] `middleware.ts` (in root)

### Step 2: Update Existing Supabase Client (10 minutes)

The file `src/app/lib/supabaseClient.ts` currently exports a named export that doesn't match imports in hooks.

**Current issue:**
```typescript
// src/app/lib/supabaseClient.ts exports:
export const supabaseBrowser = ...

// But src/hooks/useVoiceEngine.ts imports:
import { supabase } from "../app/lib/supabaseClient";  // ❌ NOT EXPORTED
```

**Fix:**
1. Keep the existing `src/app/lib/supabaseClient.ts` as-is (for backward compatibility during migration)
2. Add the correct browser client to the new location
3. Gradually migrate imports

Or delete the old file and update all imports:
```bash
# Find all imports of the old client
grep -r "from.*supabaseClient" src/

# Update to new path:
# OLD: import { supabaseBrowser } from "@/app/lib/supabaseClient"
# NEW: import { supabaseBrowser } from "@/lib/supabase/browser"
```

### Step 3: Migrate One Page at a Time (2-3 hours)

**Priority order:**

1. **`share/[token]/page.tsx`** (easiest - only reads data)
   - Replace hardcoded `http://localhost:5001` with `publicEnv.api.baseUrl`
   - Use `fetchSharedContent()` from service
   - Wrap in error handling with typed errors

2. **`settings/page.tsx`** (medium - reads + updates)
   - Replace raw `fetch()` calls with `apiClient`
   - Use `getSummaryMode()` from settings service
   - Add proper error handling

3. **`onboarding/role/page.tsx`** (medium - auth + DB)
   - Already uses Supabase correctly
   - Add error boundary
   - Improve error messages

4. **`login/page.tsx`** (medium - auth)
   - Import from `@/lib/supabase/browser` instead of old path
   - Add error handling

5. **`register/page.tsx`** (medium - auth)
   - Same as login

6. **Route Handlers** (medium)
   - `api/onboarding/profile/route.ts` - Update to use server client
   - `auth/callback/route.ts` - Ensure session refresh

7. **`hooks/useVoiceEngine.ts`** (hard - mixed concerns)
   - Fix import to use `supabaseBrowser` correctly
   - Consider moving Supabase calls to Server Actions
   - Keep only React/WebSocket logic in hook

### Step 4: Test Each Migration (5 minutes per page)

```typescript
// Checklist:
□ Component renders without errors
□ Data loads correctly
□ Errors display properly
□ No console errors
□ No TypeScript errors
□ Forms submit correctly
□ Auth flow works
□ Navigation works
```

### Step 5: Clean Up & Optimize (30 minutes)

- [ ] Delete old `src/app/lib/supabaseClient.ts`
- [ ] Remove `.env.local` from git (add to .gitignore)
- [ ] Test all features end-to-end
- [ ] Check for unused imports
- [ ] Run TypeScript check: `npm run build`
- [ ] Run linter: `npm run lint`

---

## Detailed Migration Examples

### Example 1: Migrate `share/[token]/page.tsx`

**BEFORE:**
```typescript
const response = await fetch(`http://localhost:5001/api/share/${token}`);
if (!response.ok) {
  throw new Error(errorData.error || 'Failed to load');
}
```

**AFTER:**
```typescript
import { fetchSharedContent } from '@/services/share.service';
import { isApiError, isNetworkError } from '@/lib/api/errors';

try {
  const data = await fetchSharedContent(token);
  setContent(data);
} catch (err) {
  if (isNetworkError(err)) {
    setError('Network error - please try again');
  } else if (isApiError(err)) {
    setError(err.message);
  } else {
    setError('Unknown error');
  }
}
```

### Example 2: Migrate `settings/page.tsx`

**BEFORE:**
```typescript
const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:5001";

const fetchMode = async () => {
  const res = await fetch(`${API_BASE}/get_summary_mode`);
  const data = await res.json();
  setMode(data.mode);
};
```

**AFTER:**
```typescript
import { publicEnv } from '@/lib/env';
import { getSummaryMode } from '@/services/settings.service';
import { isApiError } from '@/lib/api/errors';

// Remove hardcoded API_BASE - use from publicEnv or service

const fetchMode = async () => {
  try {
    const data = await getSummaryMode();
    setMode(data.mode);
  } catch (err) {
    if (isApiError(err)) {
      setError(err.message);
    }
  }
};
```

### Example 3: Migrate Route Handler

**BEFORE:**
```typescript
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 
                   process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);
```

**AFTER:**
```typescript
import { supabaseServerClient, extractBearerToken, getServerSession } 
  from '@/lib/supabase/server';

// Just use supabaseServerClient directly
// It's already configured with the right keys
const token = extractBearerToken(req.headers.get('authorization'));
const user = await getServerSession(token);
```

### Example 4: Fix `useVoiceEngine.ts`

**BEFORE:**
```typescript
import { supabase } from "../app/lib/supabaseClient";  // ❌ Not exported!
```

**AFTER:**
```typescript
import { supabaseBrowser } from "@/lib/supabase/browser";

// Then use it:
const { data } = await supabaseBrowser.auth.getUser();
```

---

## Validation Checklist

After implementing all changes:

### Environment
- [ ] `.env.local` has all required vars
- [ ] `.env.example` exists with template
- [ ] `publicEnv` and `privateEnv` are used correctly
- [ ] No hardcoded URLs in components
- [ ] No secrets in NEXT_PUBLIC vars

### API Client
- [ ] All fetch calls go through `apiClient` or services
- [ ] Errors are typed and handled
- [ ] Request/response types are defined
- [ ] Caching directives are set where appropriate

### Supabase
- [ ] Browser client only uses NEXT_PUBLIC keys
- [ ] Server client uses service role key
- [ ] Middleware refreshes session
- [ ] Session token is extracted correctly in Route Handlers

### Components
- [ ] Client components use services, not raw fetch
- [ ] Server components exist where possible
- [ ] Error boundaries exist
- [ ] Loading states exist
- [ ] No N+1 queries

### Security
- [ ] No secrets in browser bundle
- [ ] Authorization header properly validated
- [ ] RLS policies enforced in Supabase
- [ ] CORS configured if needed
- [ ] Rate limiting considered

### Testing
- [ ] All pages load without errors
- [ ] Auth flow works (login, register, logout)
- [ ] Data fetching works
- [ ] Share links work
- [ ] Settings save/load work
- [ ] Voice recording works
- [ ] Console has no errors

---

## Common Migration Issues & Fixes

### Issue: "Cannot find module"
**Cause:** Old imports path
**Fix:** Update to new path structure
```typescript
// OLD
import { supabaseBrowser } from "@/app/lib/supabaseClient";

// NEW
import { supabaseBrowser } from "@/lib/supabase/browser";
```

### Issue: "process.env.X is undefined"
**Cause:** Env var not set
**Fix:** Check .env.local and run validation
```bash
# Validate env
npm run build  # Will fail with clear message
```

### Issue: "SUPABASE_SERVICE_ROLE_KEY not defined"
**Cause:** Server-only var not in .env
**Fix:** Add to .env.local for development
```bash
SUPABASE_SERVICE_ROLE_KEY=your-key-here
```

### Issue: "Supabase session error in component"
**Cause:** Using server client in browser
**Fix:** Use browser client only
```typescript
// ❌ WRONG
import { supabaseServerClient } from "@/lib/supabase/server";

// ✅ RIGHT
import { supabaseBrowser } from "@/lib/supabase/browser";
```

---

## Performance Optimization Tips

After basic migration, optimize with:

1. **Add request caching**
   ```typescript
   apiClient.get('/api/data', {
     next: { revalidate: 60, tags: ['data'] }
   });
   ```

2. **Use Server Components for data fetching**
   - Move useEffect data loading to Server Components
   - Keep only interactive logic in Client Components

3. **Implement pagination**
   ```typescript
   await apiClient.get('/api/items', {
     query: { page: 1, limit: 20 }
   });
   ```

4. **Add request deduplication**
   - Browser-level: Use SWR or React Query
   - Server-level: Handled automatically by Next.js

5. **Monitor error rates**
   - Add error logging to capture production issues
   - Use error.isRetryable() to implement retry logic

---

## Timeline Estimate

- **Step 1:** 30 minutes (setup files)
- **Step 2:** 10 minutes (update Supabase client)
- **Step 3:** 2-3 hours (migrate pages)
- **Step 4:** 30 minutes (test)
- **Step 5:** 30 minutes (cleanup)

**Total: ~4-5 hours for complete migration**

Start with Step 1 and do Step 3 incrementally—you don't need to migrate everything at once.

---

## Questions?

Refer to:
- [ARCHITECTURE_REVIEW_AND_IMPROVEMENTS.md](../ARCHITECTURE_REVIEW_AND_IMPROVEMENTS.md) - Full design rationale
- Example files: `_example.refactored.tsx`, `_example.route.ts`, `_example.server-actions.ts`
- Created services: `share.service.ts`, `settings.service.ts`
