# Quick Reference Card

## File Locations
| File | Purpose |
|------|---------|
| `src/lib/env.ts` | Environment validation & access |
| `src/lib/api/client.ts` | Type-safe HTTP client |
| `src/lib/api/errors.ts` | Error types |
| `src/lib/supabase/browser.ts` | Client-side Supabase |
| `src/lib/supabase/server.ts` | Server-side Supabase |
| `src/services/*.ts` | Business logic |
| `middleware.ts` | Session refresh |

## Common Imports

### In Client Components
```typescript
import { supabaseBrowser } from '@/lib/supabase/browser';
import { apiClient } from '@/lib/api/client';
import { isApiError, isNetworkError } from '@/lib/api/errors';
import { fetchSharedContent } from '@/services/share.service';
```

### In Server Components / Actions
```typescript
import { supabaseServerClient, extractBearerToken } from '@/lib/supabase/server';
```

### Environment
```typescript
import { publicEnv, privateEnv, environment } from '@/lib/env';

// Use:
publicEnv.supabase.url           // Safe for browser
publicEnv.api.baseUrl            // API base URL
privateEnv.supabase.serviceRoleKey  // Server-only
```

## Common Patterns

### Fetch Data in Client
```typescript
'use client';
import { useEffect, useState } from 'react';
import { fetchSharedContent } from '@/services/share.service';
import { isApiError } from '@/lib/api/errors';

export default function Page() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const result = await fetchSharedContent(id);
        setData(result);
      } catch (err) {
        if (isApiError(err)) {
          setError(err.message);
        }
      }
    };
    load();
  }, [id]);

  if (error) return <div>Error: {error}</div>;
  if (!data) return <div>Loading...</div>;
  return <div>{/* render data */}</div>;
}
```

### Fetch Data on Server
```typescript
// Default - runs on server
async function DataComponent() {
  const { data, error } = await supabaseServerClient
    .from('table')
    .select('*');

  if (error) return <div>Error</div>;
  return <div>{/* render */}</div>;
}
```

### Server Action
```typescript
'use server';
import { supabaseServerClient } from '@/lib/supabase/server';
import { headers } from 'next/headers';

export async function updateThing(data: any) {
  const { error } = await supabaseServerClient
    .from('table')
    .update(data);

  if (error) throw new Error(error.message);
  return { success: true };
}

// Call from client:
// const result = await updateThing(data);
```

### Route Handler
```typescript
import { NextRequest, NextResponse } from 'next/server';
import { extractBearerToken, getServerSession } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  try {
    const token = extractBearerToken(req.headers.get('authorization'));
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await getServerSession(token);
    // ... do stuff
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
```

### Using API Client
```typescript
import { apiClient } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';

try {
  // GET
  const data = await apiClient.get<MyType>('/api/endpoint');

  // POST
  const result = await apiClient.post('/api/endpoint', { body: 'data' });

  // With options
  const cached = await apiClient.get('/api/endpoint', {
    next: { revalidate: 60, tags: ['endpoint'] }
  });
} catch (err) {
  if (isApiError(err)) {
    console.log(err.status, err.message);
  }
}
```

## Environment Variables

### Required
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Recommended
- `NEXT_PUBLIC_API_BASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

### Optional
- `LOG_LEVEL`
- `NEXT_PUBLIC_ANALYTICS_ENABLED`

See `.env.example` for template

## Error Handling

### Type Guards
```typescript
import { isApiError, isNetworkError, isValidationError } from '@/lib/api/errors';

try {
  // ...
} catch (err) {
  if (isApiError(err)) {
    if (err.isAuthError()) { /* 401 */ }
    if (err.isServerError()) { /* 5xx */ }
    if (err.isRetryable()) { /* can retry */ }
  } else if (isNetworkError(err)) {
    if (err.isTimeout()) { /* timeout */ }
  } else if (isValidationError(err)) {
    // JSON parse error
  }
}
```

## Folder Structure
```
src/
├── lib/
│   ├── env.ts                  # Environment
│   ├── api/
│   │   ├── client.ts           # Fetch wrapper
│   │   └── errors.ts           # Error types
│   └── supabase/
│       ├── browser.ts          # Browser client
│       └── server.ts           # Server client
├── services/                   # Business logic
├── types/                      # TypeScript types
├── app/                        # Next.js pages
└── hooks/                      # React hooks
```

## Running the App

```bash
# Install deps
npm install

# Validate environment (must do this)
npm run build

# Run in development
npm run dev

# Open browser
open http://localhost:3000
```

## Common Issues

| Issue | Solution |
|-------|----------|
| "Cannot find module @/lib/env" | Create file, check path |
| "process.env.X is undefined" | Check .env.local has var |
| Import from wrong path | Use paths from "Common Imports" above |
| "supabase is not exported" | Import from @/lib/supabase/browser |
| 401 errors on routes | Check Bearer token in Authorization header |
| Environment validation fails | Run `npm run build` to see what's missing |

## Key Rules

1. ✅ Browser client = `supabaseBrowser` + `NEXT_PUBLIC_*` vars only
2. ✅ Server client = `supabaseServerClient` + service role key
3. ✅ All fetch calls = go through `apiClient` or services
4. ✅ All errors = typed and distinguishable
5. ✅ Environment = validated at startup
6. ✅ No hardcoded URLs = use `publicEnv.api.baseUrl`
7. ✅ No secrets in browser bundle = use `privateEnv` server-side only

## Next Steps

1. Read **REVIEW_SUMMARY.md** - Overview
2. Read **ARCHITECTURE_REVIEW_AND_IMPROVEMENTS.md** - Full details
3. Follow **IMPLEMENTATION_GUIDE.md** - Migration steps
4. Reference example files - Working patterns
5. Test each page - End-to-end validation

---

**Need help?** Check the detailed docs in root folder.
