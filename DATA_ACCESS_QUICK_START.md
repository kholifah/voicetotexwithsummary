/**
 * DATA ACCESS LAYER: QUICK START GUIDE
 * 
 * How to import and use the unified data access layer in your app
 */

// ============================================================================
// IMPORTS: Where & How
// ============================================================================

/**
 * IN CLIENT COMPONENTS & HOOKS:
 */
import { dataAccess, handleDataAccessError, isDataAccessError } from '@/lib/data-access';

/**
 * IN SERVER COMPONENTS & SERVER ACTIONS:
 */
import { serverDataAccess, handleDataAccessError } from '@/lib/data-access';

/**
 * ERROR HANDLING ONLY:
 */
import { handleDataAccessError, isDataAccessError } from '@/lib/data-access';

// ============================================================================
// AUTHENTICATION OPERATIONS (Client-side)
// ============================================================================

/**
 * Sign in with email/password
 */
async function handleLogin(email: string, password: string) {
  try {
    await dataAccess.supabase.auth.signIn(email, password);
    // Success - user is now signed in
  } catch (err) {
    const message = handleDataAccessError(err);
    console.error('Login failed:', message);
  }
}

/**
 * Sign up new user
 */
async function handleSignUp(email: string, password: string) {
  try {
    await dataAccess.supabase.auth.signUp(email, password);
    // User created - may need email confirmation
  } catch (err) {
    const message = handleDataAccessError(err);
    console.error('Signup failed:', message);
  }
}

/**
 * OAuth sign-in (Google, GitHub, etc.)
 */
async function handleOAuthSignIn(provider: 'google' | 'github') {
  try {
    await dataAccess.supabase.auth.signInWithOAuth(provider);
    // User signed in via OAuth
  } catch (err) {
    const message = handleDataAccessError(err);
    console.error('OAuth login failed:', message);
  }
}

/**
 * Reset password
 */
async function handlePasswordReset(email: string) {
  try {
    await dataAccess.supabase.auth.resetPassword(email);
    // Email sent - user can reset password
  } catch (err) {
    const message = handleDataAccessError(err);
    console.error('Password reset failed:', message);
  }
}

/**
 * Get current user
 */
async function fetchUser() {
  try {
    const user = await dataAccess.supabase.auth.getUser();
    return user;
  } catch (err) {
    console.error('Could not fetch user:', handleDataAccessError(err));
    return null;
  }
}

/**
 * Get current session
 */
async function fetchSession() {
  try {
    const session = await dataAccess.supabase.auth.getSession();
    return session;
  } catch (err) {
    console.error('Could not fetch session:', handleDataAccessError(err));
    return null;
  }
}

/**
 * Update user profile
 */
async function updateProfile(attributes: { email?: string; password?: string }) {
  try {
    await dataAccess.supabase.auth.updateUser(attributes);
    // User updated
  } catch (err) {
    const message = handleDataAccessError(err);
    console.error('Profile update failed:', message);
  }
}

/**
 * Sign out
 */
async function handleSignOut() {
  try {
    await dataAccess.supabase.auth.signOut();
    // User signed out
  } catch (err) {
    const message = handleDataAccessError(err);
    console.error('Sign out failed:', message);
  }
}

/**
 * Subscribe to auth changes
 */
function setupAuthListener() {
  return dataAccess.supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN') {
      console.log('User signed in');
    } else if (event === 'SIGNED_OUT') {
      console.log('User signed out');
    }
  });
}

// ============================================================================
// DATABASE OPERATIONS (Client-side)
// ============================================================================

/**
 * Get multiple rows
 */
async function fetchHistories() {
  try {
    const data = await dataAccess.supabase.db.get('histories', {
      select: 'id,title,created_at',
      order: { column: 'created_at', ascending: false },
      limit: 10,
    });
    return data;
  } catch (err) {
    console.error('Failed to fetch histories:', handleDataAccessError(err));
  }
}

/**
 * Get single row
 */
async function fetchProfile(userId: string) {
  try {
    const data = await dataAccess.supabase.db.getSingle('profiles', {
      eq: { id: userId },
    });
    return data;
  } catch (err) {
    console.error('Failed to fetch profile:', handleDataAccessError(err));
  }
}

/**
 * Insert new row
 */
async function createHistory(payload: { title: string; content: string }) {
  try {
    const result = await dataAccess.supabase.db.insert('histories', payload);
    return result;
  } catch (err) {
    console.error('Failed to create history:', handleDataAccessError(err));
  }
}

/**
 * Update row
 */
async function updateHistory(historyId: string, data: { title: string }) {
  try {
    await dataAccess.supabase.db.update('histories', data, { id: historyId });
  } catch (err) {
    console.error('Failed to update history:', handleDataAccessError(err));
  }
}

/**
 * Delete row
 */
async function deleteHistory(historyId: string) {
  try {
    await dataAccess.supabase.db.delete('histories', { id: historyId });
  } catch (err) {
    console.error('Failed to delete history:', handleDataAccessError(err));
  }
}

// ============================================================================
// REST API OPERATIONS (Client or Server)
// ============================================================================

/**
 * GET request
 */
async function fetchSummaryMode() {
  try {
    const response = await dataAccess.api.get('/get_summary_mode');
    return response;
  } catch (err) {
    console.error('Failed to fetch mode:', handleDataAccessError(err));
  }
}

/**
 * GET with type safety
 */
interface SummaryResponse {
  mode: 'summary' | 'detailed';
}

async function fetchSummaryModeTyped() {
  try {
    const response = await dataAccess.api.get<SummaryResponse>('/get_summary_mode');
    console.log('Mode:', response.mode); // TypeScript knows this field exists
    return response;
  } catch (err) {
    console.error('Failed to fetch mode:', handleDataAccessError(err));
  }
}

/**
 * POST request
 */
async function updateSummaryMode(mode: 'summary' | 'detailed') {
  try {
    const response = await dataAccess.api.post('/update_summary_mode', { mode });
    return response;
  } catch (err) {
    console.error('Failed to update mode:', handleDataAccessError(err));
  }
}

/**
 * PUT request
 */
async function updateVoiceSettings(settings: { voice: string; speed: number }) {
  try {
    const response = await dataAccess.api.put('/voice/settings', settings);
    return response;
  } catch (err) {
    console.error('Failed to update settings:', handleDataAccessError(err));
  }
}

/**
 * DELETE request
 */
async function deleteShareLink(token: string) {
  try {
    await dataAccess.api.delete(`/api/share/${token}`);
  } catch (err) {
    console.error('Failed to delete share:', handleDataAccessError(err));
  }
}

/**
 * GET with query parameters
 */
async function searchHistories(query: string) {
  try {
    const response = await dataAccess.api.get('/histories/search', {
      params: { q: query },
    });
    return response;
  } catch (err) {
    console.error('Failed to search:', handleDataAccessError(err));
  }
}

// ============================================================================
// SERVER-ONLY OPERATIONS
// ============================================================================

/**
 * Server Component: Fetch data
 */
async function ServerHistoryList() {
  try {
    const histories = await serverDataAccess.supabase.db.get('histories', {
      select: 'id,title,created_at',
    });

    return (
      <div>
        {histories.map((h) => (
          <div key={h.id}>{h.title}</div>
        ))}
      </div>
    );
  } catch (err) {
    return <div>Error: {handleDataAccessError(err)}</div>;
  }
}

/**
 * Server Action: Mutate data
 */
'use server';
import { serverDataAccess } from '@/lib/data-access';

export async function createHistoryAction(formData: FormData) {
  try {
    const title = formData.get('title') as string;
    const content = formData.get('content') as string;

    const result = await serverDataAccess.supabase.db.insert('histories', {
      title,
      content,
    });

    return { success: true, id: result.id };
  } catch (err) {
    console.error('Server action error:', handleDataAccessError(err));
    return { success: false, error: handleDataAccessError(err) };
  }
}

/**
 * Server Action: API call
 */
export async function fetchBackendDataAction() {
  try {
    const data = await serverDataAccess.api.get('/internal-api/statistics');
    return { success: true, data };
  } catch (err) {
    return { success: false, error: handleDataAccessError(err) };
  }
}

/**
 * Route Handler
 */
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  try {
    // Extract user ID from auth header, params, etc.
    const userId = 'user-123';

    const profile = await serverDataAccess.supabase.db.getSingle('profiles', {
      eq: { id: userId },
    });

    return NextResponse.json(profile);
  } catch (err) {
    return NextResponse.json(
      { error: handleDataAccessError(err) },
      { status: 500 }
    );
  }
}

// ============================================================================
// ERROR HANDLING
// ============================================================================

/**
 * Basic error handling
 */
async function operation() {
  try {
    const data = await dataAccess.api.get('/endpoint');
    return data;
  } catch (err) {
    // This handles all error types and returns user-friendly message
    const message = handleDataAccessError(err);
    console.error(message);
  }
}

/**
 * Advanced error handling with type guards
 */
async function operationWithTypeGuards() {
  try {
    const data = await dataAccess.api.get('/endpoint');
    return data;
  } catch (err) {
    if (isDataAccessError(err)) {
      // This is a known data access error
      switch (err.type) {
        case 'NETWORK_ERROR':
          console.error('Network issue - retry?');
          break;
        case 'AUTH_ERROR':
          console.error('User not authenticated - redirect to login');
          break;
        case 'VALIDATION_ERROR':
          console.error('Invalid request data');
          break;
        default:
          console.error('Unknown error');
      }
    } else {
      // Unknown error type
      console.error('Unexpected error:', err);
    }
  }
}

/**
 * Error handling in React state
 */
export function ExampleComponent() {
  const [data, setData] = useState(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await dataAccess.api.get('/endpoint');
      setData(result);
    } catch (err) {
      // Unified error handling
      setError(handleDataAccessError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {error && <div className="error">{error}</div>}
      {loading && <div>Loading...</div>}
      {data && <div>{JSON.stringify(data)}</div>}
      <button onClick={fetchData}>Load Data</button>
    </div>
  );
}

// ============================================================================
// COMMON PATTERNS
// ============================================================================

/**
 * Pattern: useEffect with cleanup
 */
function PatternUseEffect() {
  const [data, setData] = useState(null);

  useEffect(() => {
    let mounted = true;

    const loadData = async () => {
      try {
        const result = await dataAccess.api.get('/endpoint');
        if (mounted) {
          setData(result);
        }
      } catch (err) {
        console.error(handleDataAccessError(err));
      }
    };

    loadData();

    return () => {
      mounted = false; // Cleanup
    };
  }, []);

  return <div>{data && JSON.stringify(data)}</div>;
}

/**
 * Pattern: Custom hook
 */
function useApiData(endpoint: string) {
  const [data, setData] = useState(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const result = await dataAccess.api.get(endpoint);
        setData(result);
      } catch (err) {
        setError(handleDataAccessError(err));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [endpoint]);

  return { data, error, loading };
}

/**
 * Pattern: Form submission
 */
function PatternFormSubmission() {
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      const formData = new FormData(e.currentTarget);
      const result = await dataAccess.api.post('/form-endpoint', {
        field1: formData.get('field1'),
        field2: formData.get('field2'),
      });
      console.log('Success:', result);
    } catch (err) {
      console.error('Form error:', handleDataAccessError(err));
    }
  };

  return <form onSubmit={handleSubmit}>{/* fields */}</form>;
}

/**
 * Pattern: Mutation with optimistic update
 */
function PatternOptimisticUpdate() {
  const [items, setItems] = useState([
    { id: 1, title: 'Item 1' },
    { id: 2, title: 'Item 2' },
  ]);

  const deleteItem = async (id: number) => {
    // Optimistic update - remove from UI immediately
    setItems((prev) => prev.filter((item) => item.id !== id));

    try {
      // Then confirm with server
      await dataAccess.api.delete(`/items/${id}`);
    } catch (err) {
      // If failed, could refetch or show error
      console.error('Delete failed:', handleDataAccessError(err));
      // Optionally: refetch items list
    }
  };

  return (
    <div>
      {items.map((item) => (
        <div key={item.id}>
          {item.title}
          <button onClick={() => deleteItem(item.id)}>Delete</button>
        </div>
      ))}
    </div>
  );
}
