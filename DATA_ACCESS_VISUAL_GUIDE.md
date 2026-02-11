# 📊 Data Access Layer - Visual Architecture & Quick Reference

## High-Level Architecture

```
YOUR APPLICATION
│
├─ CLIENT COMPONENTS / HOOKS (useEffect, onClick, etc.)
│  │
│  └─► dataAccess (browser context)
│       │
│       ├─► supabase.auth (Sign in, sign up, get user, etc.)
│       │
│       ├─► supabase.db (SELECT, INSERT, UPDATE, DELETE)
│       │
│       └─► api (GET, POST, PUT, DELETE)
│
├─ SERVER COMPONENTS / ACTIONS / ROUTES
│  │
│  └─► serverDataAccess (server context)
│       │
│       ├─► supabase.db (SELECT, INSERT, UPDATE, DELETE with RLS)
│       │
│       └─► api (GET, POST, PUT, DELETE)
│
└─ INFRASTRUCTURE
    ├─ Environment Variables (env.ts)
    ├─ API Client (api/client.ts)
    ├─ Error Handling (api/errors.ts, handleDataAccessError)
    ├─ Supabase Browser Client (supabase/browser.ts)
    └─ Supabase Server Client (supabase/server.ts)
```

---

## Import Paths (Copy & Paste)

### Client Components
```typescript
import { dataAccess, handleDataAccessError, isDataAccessError } from '@/lib/data-access';
```

### Server Components / Actions
```typescript
import { serverDataAccess, handleDataAccessError } from '@/lib/data-access';
```

### Error Handling Only
```typescript
import { handleDataAccessError, isDataAccessError } from '@/lib/data-access';
```

---

## Operation Reference Matrix

| Operation | Client | Server | Method | File | Example |
|-----------|--------|--------|--------|------|---------|
| **AUTH** | | | | | |
| Sign In | ✅ | ❌ | `dataAccess.supabase.auth.signIn(email, pwd)` | data-access.ts | `await dataAccess.supabase.auth.signIn('user@example.com', 'password')` |
| Sign Up | ✅ | ❌ | `dataAccess.supabase.auth.signUp(email, pwd)` | data-access.ts | `await dataAccess.supabase.auth.signUp('new@example.com', 'password')` |
| Get User | ✅ | ❌ | `dataAccess.supabase.auth.getUser()` | data-access.ts | `const user = await dataAccess.supabase.auth.getUser()` |
| Sign Out | ✅ | ❌ | `dataAccess.supabase.auth.signOut()` | data-access.ts | `await dataAccess.supabase.auth.signOut()` |
| **DATABASE** | | | | | |
| Get Many | ✅ | ✅ | `dataAccess.supabase.db.get('table')` | data-access.ts | `const items = await dataAccess.supabase.db.get('items')` |
| Get One | ✅ | ✅ | `dataAccess.supabase.db.getSingle('table', {eq: {id}})` | data-access.ts | `const item = await dataAccess.supabase.db.getSingle('items', {eq: {id: '123'}})` |
| Insert | ✅ | ✅ | `dataAccess.supabase.db.insert('table', data)` | data-access.ts | `await dataAccess.supabase.db.insert('items', {name: 'New'})` |
| Update | ✅ | ✅ | `dataAccess.supabase.db.update('table', data, {id})` | data-access.ts | `await dataAccess.supabase.db.update('items', {name: 'Updated'}, {id: '123'})` |
| Delete | ✅ | ✅ | `dataAccess.supabase.db.delete('table', {id})` | data-access.ts | `await dataAccess.supabase.db.delete('items', {id: '123'})` |
| **REST API** | | | | | |
| GET | ✅ | ✅ | `dataAccess.api.get('/endpoint')` | api/client.ts | `const data = await dataAccess.api.get('/users/profile')` |
| POST | ✅ | ✅ | `dataAccess.api.post('/endpoint', data)` | api/client.ts | `await dataAccess.api.post('/users/profile', {name: 'John'})` |
| PUT | ✅ | ✅ | `dataAccess.api.put('/endpoint', data)` | api/client.ts | `await dataAccess.api.put('/users/profile', {name: 'Jane'})` |
| DELETE | ✅ | ✅ | `dataAccess.api.delete('/endpoint')` | api/client.ts | `await dataAccess.api.delete('/users/profile')` |
| **ERROR HANDLING** | | | | | |
| Handle Error | ✅ | ✅ | `handleDataAccessError(error)` | data-access.ts | `const msg = handleDataAccessError(err); setError(msg)` |
| Type Guard | ✅ | ✅ | `isDataAccessError(error)` | data-access.ts | `if (isDataAccessError(err)) { /* known error */ }` |

---

## Code Pattern Guide

### Pattern: Component with Data Fetching
```typescript
'use client';
import { useState, useEffect } from 'react';
import { dataAccess, handleDataAccessError } from '@/lib/data-access';

export default function MyComponent() {
  const [data, setData] = useState(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const result = await dataAccess.api.get('/endpoint');
        setData(result);
        setError(null);
      } catch (err) {
        setError(handleDataAccessError(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div>Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  return <div>{data && JSON.stringify(data)}</div>;
}
```

### Pattern: Form Submission
```typescript
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  try {
    const result = await dataAccess.api.post('/endpoint', {
      field1: value1,
      field2: value2,
    });
    showSuccess('Success!');
  } catch (err) {
    setError(handleDataAccessError(err));
  }
};
```

### Pattern: Server Action
```typescript
'use server';
import { serverDataAccess, handleDataAccessError } from '@/lib/data-access';

export async function myServerAction(formData: FormData) {
  try {
    const result = await serverDataAccess.supabase.db.insert('items', {
      name: formData.get('name'),
    });
    return { success: true, id: result.id };
  } catch (err) {
    return { success: false, error: handleDataAccessError(err) };
  }
}
```

### Pattern: Authentication
```typescript
const handleLogin = async (email: string, password: string) => {
  try {
    await dataAccess.supabase.auth.signIn(email, password);
    // User is signed in - redirect handled elsewhere
  } catch (err) {
    setError(handleDataAccessError(err));
  }
};
```

---

## Environment Variables Checklist

Required in `.env.local`:
```
✅ NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
✅ NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
✅ NEXT_PUBLIC_API_BASE_URL=http://localhost:5000
✅ SUPABASE_SERVICE_ROLE_KEY=your-service-key
```

Never commit these to git - add to `.gitignore`:
```
.env.local
.env.local.backup
```

---

## Before → After Comparison

### URL Handling
```typescript
// BEFORE ❌
const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://127.0.0.1:5001';
const res = await fetch(`${API_BASE}/endpoint`);

// AFTER ✅
const res = await dataAccess.api.get('/endpoint');
// (URL from env handled internally)
```

### Supabase Database
```typescript
// BEFORE ❌
const { data, error } = await supabase
  .from('items')
  .select('*')
  .order('created_at', { ascending: false });

if (error) throw error;

// AFTER ✅
const data = await dataAccess.supabase.db.get('items', {
  order: { column: 'created_at', ascending: false },
});
```

### Error Handling
```typescript
// BEFORE ❌
try {
  // ...
} catch (err: any) {
  setError(err.message || 'An error occurred');
}

// AFTER ✅
try {
  // ...
} catch (err) {
  setError(handleDataAccessError(err));
}
```

---

## Component Types & Usage

### Client Component
```typescript
'use client';  // ← Required

import { dataAccess } from '@/lib/data-access';

export default function MyComponent() {
  // ✅ Can use dataAccess
  // ✅ Can use hooks (useState, useEffect)
  // ❌ Cannot use serverDataAccess
  // ❌ Cannot directly use Node.js APIs
}
```

### Server Component
```typescript
// No 'use client' - this is server by default

import { serverDataAccess } from '@/lib/data-access';

export default async function MyComponent() {
  // ✅ Can use serverDataAccess
  // ✅ Can use Node.js APIs
  // ❌ Cannot use hooks
  // ❌ Cannot use client-only libraries
}
```

### Server Action
```typescript
'use server';  // ← Required

import { serverDataAccess } from '@/lib/data-access';

export async function myAction(data: any) {
  // ✅ Can use serverDataAccess
  // ✅ Can be called from client components
  // ✅ Can use Node.js APIs
  // ❌ Cannot use hooks
}
```

### Route Handler
```typescript
import { serverDataAccess } from '@/lib/data-access';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  // ✅ Can use serverDataAccess
  // ✅ Can use Node.js APIs
  // ❌ Cannot use hooks
  // Return NextResponse
}
```

---

## Error Handling Flow

```
Operation
  │
  └─► Error Occurs
       │
       ├─► Network Error?
       │   └─► handleDataAccessError()
       │       └─► "Network error - check connection"
       │
       ├─► Auth Error (401)?
       │   └─► handleDataAccessError()
       │       └─► "Please sign in"
       │
       ├─► Validation Error?
       │   └─► handleDataAccessError()
       │       └─► "Invalid input"
       │
       └─► Server Error (500)?
           └─► handleDataAccessError()
               └─► "Server error - try again"

setError(message)  ← User-friendly message
```

---

## Migration Checklist (Simplified)

For each file:
1. Update import: Remove `supabaseBrowser`, add `dataAccess`/`serverDataAccess`
2. Replace calls: `fetch()` → `dataAccess.api.*()`, `supabase.*()` → `dataAccess.*()` 
3. Replace errors: `err.message` → `handleDataAccessError(err)`
4. Test: Run app, verify it works
5. Commit: `git commit -m "Migrate: [file]"`

---

## Common Code Snippets

### Get User Profile
```typescript
const user = await dataAccess.supabase.auth.getUser();
console.log(user.email);
```

### Fetch Items from Database
```typescript
const items = await dataAccess.supabase.db.get('items', {
  select: 'id,name,created_at',
  limit: 10,
});
```

### Create New Item
```typescript
const newItem = await dataAccess.supabase.db.insert('items', {
  name: 'My Item',
  description: 'A description',
});
```

### Update Item
```typescript
await dataAccess.supabase.db.update(
  'items',
  { name: 'Updated Name' },
  { id: itemId }
);
```

### Delete Item
```typescript
await dataAccess.supabase.db.delete('items', { id: itemId });
```

### Fetch from API
```typescript
const data = await dataAccess.api.get('/endpoint');
```

### Send to API
```typescript
const response = await dataAccess.api.post('/endpoint', {
  field1: value1,
  field2: value2,
});
```

---

## Files You Have

```
✅ frontend/src/lib/data-access.ts         (Main layer)
✅ frontend/src/lib/env.ts                 (Environment)
✅ frontend/src/lib/api/client.ts          (HTTP client)
✅ frontend/src/lib/api/errors.ts          (Error types)
✅ frontend/src/lib/supabase/browser.ts    (Browser)
✅ frontend/src/lib/supabase/server.ts     (Server)
✅ middleware.ts                           (Session refresh)
✅ .env.example                            (Template)
```

---

## Files You Need to Migrate

```
Frontend pages/components:
□ src/app/login/page.tsx
□ src/app/register/page.tsx
□ src/app/settings/page.tsx
□ src/app/share/[token]/page.tsx
□ src/components/VoicePanel.tsx
... and more (see MIGRATION_CHECKLIST.md)
```

---

## Success = ✅

- No hardcoded URLs
- No raw fetch() calls
- No direct supabaseBrowser imports
- Error handling is consistent
- All features working
- No TypeScript errors

---

## Next Step

→ Open [DATA_ACCESS_MIGRATION_INDEX.md](DATA_ACCESS_MIGRATION_INDEX.md) for complete documentation
