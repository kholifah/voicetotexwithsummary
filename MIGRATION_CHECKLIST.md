/**
 * DATA ACCESS LAYER MIGRATION CHECKLIST
 * 
 * Track your progress as you migrate to the unified data access layer
 */

# PRE-MIGRATION PREPARATION

## Verification
- [ ] Read DATA_ACCESS_QUICK_START.md to understand imports
- [ ] Read DATA_ACCESS_MIGRATION.md for overall strategy
- [ ] Review MIGRATION_EXAMPLE_SETTINGS.md (settings page example)
- [ ] Review MIGRATION_EXAMPLE_SHARE.md (share page example)
- [ ] Verify data-access.ts exists in `frontend/src/lib/`
- [ ] Verify env.ts exists in `frontend/src/lib/`
- [ ] Verify .env.local includes NEXT_PUBLIC_API_BASE_URL
- [ ] Verify no TypeScript errors in data-access.ts

## Git Setup
- [ ] Create new branch: `git checkout -b feat/data-access-migration`
- [ ] Commit current state: `git commit -m "Before data access migration"`

---

# PHASE 1: CLIENT COMPONENTS (2-3 hours)

## Authentication Pages

### Login Page
File: `frontend/src/app/login/page.tsx`
- [ ] Update imports: remove `supabaseBrowser`, add `dataAccess, handleDataAccessError`
- [ ] Replace `supabaseBrowser.auth.signInWithPassword()` with `dataAccess.supabase.auth.signIn()`
- [ ] Update error handling to use `handleDataAccessError()`
- [ ] Test: Login with valid credentials works
- [ ] Test: Error message shows for invalid credentials
- [ ] Verify: No TypeScript errors
- [ ] Commit: `git commit -m "Migrate: login page to data access layer"`

### Register Page
File: `frontend/src/app/register/page.tsx`
- [ ] Update imports
- [ ] Replace `supabaseBrowser.auth.signUp()` with `dataAccess.supabase.auth.signUp()`
- [ ] Update error handling
- [ ] Test: Registration works
- [ ] Test: Error handling works
- [ ] Verify: No TypeScript errors
- [ ] Commit: `git commit -m "Migrate: register page to data access layer"`

### Update Password Page
File: `frontend/src/app/auth/update-password/page.tsx`
- [ ] Update imports
- [ ] Replace Supabase calls with dataAccess equivalents
- [ ] Update error handling
- [ ] Test: Password update works
- [ ] Verify: No TypeScript errors
- [ ] Commit: `git commit -m "Migrate: update password page"`

## Settings Pages

### Settings Page
File: `frontend/src/app/settings/page.tsx`
- [ ] Update imports (remove hardcoded API_BASE)
- [ ] Replace `fetch()` calls with `dataAccess.api.get()` and `dataAccess.api.post()`
- [ ] Remove hardcoded `API_BASE` or `localhost:5001`
- [ ] Update error handling to use `handleDataAccessError()`
- [ ] Test: Initial load fetches settings
- [ ] Test: Updating settings works
- [ ] Test: Error handling for network failures
- [ ] Verify: Using env variable (not hardcoded URL)
- [ ] Verify: No TypeScript errors
- [ ] Commit: `git commit -m "Migrate: settings page to data access layer"`

### Onboarding Role Page
File: `frontend/src/app/onboarding/role/page.tsx`
- [ ] Update imports
- [ ] Replace `supabaseBrowser` calls with `dataAccess.supabase`
- [ ] Update error handling
- [ ] Test: Role selection works
- [ ] Test: Data saved to database
- [ ] Verify: No TypeScript errors
- [ ] Commit: `git commit -m "Migrate: onboarding role page"`

## Share & History Pages

### Share Page
File: `frontend/src/app/share/[token]/page.tsx`
- [ ] Update imports (remove hardcoded localhost:5001)
- [ ] Replace `fetch()` with `dataAccess.api.get()`
- [ ] Update error handling
- [ ] Test: Valid token loads content
- [ ] Test: Invalid token shows error
- [ ] Test: Network error shows appropriate message
- [ ] Verify: No hardcoded URLs
- [ ] Verify: No TypeScript errors
- [ ] Commit: `git commit -m "Migrate: share page to data access layer"`

### History Page
File: `frontend/src/app/history/page.tsx`
- [ ] Update imports
- [ ] Replace Supabase/fetch with `dataAccess`
- [ ] Update error handling
- [ ] Test: History loads
- [ ] Test: Delete/update operations work
- [ ] Verify: No TypeScript errors
- [ ] Commit: `git commit -m "Migrate: history page"`

### Dashboard Page
File: `frontend/src/app/dashboard/page.tsx`
- [ ] Update imports
- [ ] Replace all data fetches with dataAccess
- [ ] Update error handling
- [ ] Test: Dashboard loads data
- [ ] Test: All features work
- [ ] Verify: No TypeScript errors
- [ ] Commit: `git commit -m "Migrate: dashboard page"`

### Detail Page
File: `frontend/src/app/detail/[id]/page.tsx`
- [ ] Update imports
- [ ] Replace data fetches with dataAccess
- [ ] Update error handling
- [ ] Test: Page loads with correct data
- [ ] Verify: No TypeScript errors
- [ ] Commit: `git commit -m "Migrate: detail page"`

## Other Client Components

### VoicePanel Component
File: `frontend/src/app/components/VoicePanel.tsx`
- [ ] Update imports
- [ ] Replace all Supabase/fetch calls
- [ ] Update error handling
- [ ] Test: Voice features work
- [ ] Verify: No TypeScript errors
- [ ] Commit: `git commit -m "Migrate: VoicePanel component"`

### SharePopup Component
File: `frontend/src/app/components/SharePopup.tsx`
- [ ] Update imports
- [ ] Replace fetch/Supabase calls with dataAccess
- [ ] Update error handling
- [ ] Test: Share functionality works
- [ ] Verify: No TypeScript errors
- [ ] Commit: `git commit -m "Migrate: SharePopup component"`

---

# PHASE 2: SERVER COMPONENTS & ACTIONS (1-2 hours)

## Server Components
- [ ] Identify any server components (check for `async` functions)
- [ ] Update imports to use `serverDataAccess`
- [ ] Replace Supabase calls with `serverDataAccess.supabase`
- [ ] Replace fetch calls with `serverDataAccess.api`
- [ ] Update error handling
- [ ] Test: Data loads correctly
- [ ] Verify: No TypeScript errors
- [ ] Commit: `git commit -m "Migrate: server components"`

## Server Actions
- [ ] Identify all server actions (look for `'use server'`)
- [ ] Update imports to use `serverDataAccess`
- [ ] Replace Supabase calls
- [ ] Replace fetch calls
- [ ] Update error handling
- [ ] Test: Actions execute correctly
- [ ] Verify: No TypeScript errors
- [ ] Commit: `git commit -m "Migrate: server actions"`

---

# PHASE 3: ROUTE HANDLERS (1 hour)

## API Route Handlers
File: `frontend/src/app/api/**`

### Auth Callback Handler
File: `frontend/src/app/auth/callback/route.ts`
- [ ] Review current implementation
- [ ] Update imports if needed
- [ ] Replace Supabase calls with dataAccess
- [ ] Update error handling
- [ ] Test: Callback flow works
- [ ] Verify: No TypeScript errors
- [ ] Commit: `git commit -m "Migrate: auth callback route"`

### Onboarding Profile Handler
File: `frontend/src/app/api/onboarding/profile/route.ts`
- [ ] Review current implementation
- [ ] Update imports
- [ ] Replace Supabase calls
- [ ] Replace fetch calls
- [ ] Update error handling
- [ ] Test: Endpoint works
- [ ] Verify: No TypeScript errors
- [ ] Commit: `git commit -m "Migrate: onboarding profile route"`

### Other Route Handlers
- [ ] List all routes in `src/app/api/`
- [ ] Update each with dataAccess
- [ ] Test: All routes functional
- [ ] Commit: `git commit -m "Migrate: all API routes"`

---

# PHASE 4: HOOKS & SERVICES (1-2 hours)

## Hooks

### useVoiceEngine Hook
File: `frontend/src/hooks/useVoiceEngine.ts`
- [ ] Review current implementation
- [ ] Check if uses raw Supabase/fetch
- [ ] Refactor to use dataAccess (consider moving logic to Server Actions)
- [ ] Update error handling
- [ ] Test: Hook works correctly
- [ ] Verify: No TypeScript errors
- [ ] Commit: `git commit -m "Migrate: useVoiceEngine hook"`

## Services

### share.service.ts
File: `frontend/src/services/share.service.ts`
- [ ] Review current implementation
- [ ] Update to use `dataAccess` for API calls
- [ ] Keep Supabase calls if applicable
- [ ] Update error handling
- [ ] Test: Share service works
- [ ] Verify: No TypeScript errors
- [ ] Commit: `git commit -m "Migrate: share service"`

### settings.service.ts
File: `frontend/src/services/settings.service.ts`
- [ ] Review current implementation
- [ ] Update to use `dataAccess` for API calls
- [ ] Update error handling
- [ ] Test: Settings service works
- [ ] Verify: No TypeScript errors
- [ ] Commit: `git commit -m "Migrate: settings service"`

---

# PHASE 5: CLEANUP (30 minutes)

## Code Cleanup
- [ ] Search for `localhost:5001` - should find 0 results
- [ ] Search for `process.env.NEXT_PUBLIC_API_BASE` - verify only in env.ts
- [ ] Search for unused imports (supabaseBrowser, raw fetch)
- [ ] Remove unused imports
- [ ] Remove old API_BASE variable definitions
- [ ] Remove any duplicate error handling code
- [ ] Commit: `git commit -m "Clean: remove unused imports and code"`

## Type Safety
- [ ] Run TypeScript check: `npm run type-check` or `tsc --noEmit`
- [ ] Fix any TypeScript errors
- [ ] Verify all API calls are type-safe
- [ ] Commit: `git commit -m "Fix: TypeScript errors"`

## Testing
- [ ] Manual test: Login/logout works
- [ ] Manual test: Create/read/update/delete operations work
- [ ] Manual test: Error messages are user-friendly
- [ ] Manual test: Network errors handled gracefully
- [ ] Manual test: Session refresh works
- [ ] Test with slow network (DevTools throttle)
- [ ] Test with no network
- [ ] Commit: `git commit -m "Test: all features working"`

## Documentation
- [ ] Update README if needed
- [ ] Add migration notes in CHANGELOG
- [ ] Document any breaking changes
- [ ] Commit: `git commit -m "Docs: update documentation"`

---

# FINAL VERIFICATION

## Build & Deploy
- [ ] `npm run build` succeeds with no errors
- [ ] `npm run build` has no warnings about unused code
- [ ] Deploy to staging environment
- [ ] Test all features on staging
- [ ] Check staging logs for any errors
- [ ] Deploy to production (if ready)

## Commit History
Verify clean commit history:
```
- Migrate: login page to data access layer
- Migrate: register page to data access layer
- Migrate: update password page
- Migrate: settings page to data access layer
- ... (all other pages)
- Clean: remove unused imports and code
- Fix: TypeScript errors
- Test: all features working
- Docs: update documentation
```

## Final Checks
- [ ] All hardcoded URLs removed
- [ ] All data access uses dataAccess or serverDataAccess
- [ ] Error handling is consistent
- [ ] No unused imports
- [ ] No TypeScript errors
- [ ] No console warnings
- [ ] All tests passing
- [ ] Ready for code review

---

# ROLLBACK PLAN (If Needed)

If issues arise:
1. `git checkout main` (or previous branch)
2. Identify the problematic page
3. Revert commit with `git revert <commit-hash>`
4. Fix issue
5. Recommit

---

# POST-MIGRATION

## Monitor
- [ ] Monitor error tracking (Sentry, etc.) for increased errors
- [ ] Monitor performance metrics
- [ ] Monitor API response times
- [ ] Check user feedback for issues

## Optimization (Optional)
- [ ] Consider adding caching via revalidateTags()
- [ ] Consider adding request deduplication
- [ ] Consider adding retry logic for transient failures
- [ ] Consider adding request logging

## Documentation
- [ ] Create migration summary
- [ ] Update contribution guidelines
- [ ] Share lessons learned with team
- [ ] Update architecture documentation
