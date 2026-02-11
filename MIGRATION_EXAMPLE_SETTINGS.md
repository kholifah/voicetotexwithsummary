/**
 * EXAMPLE: SETTINGS PAGE MIGRATION
 * 
 * Shows exactly how to migrate src/app/settings/page.tsx
 * from scattered API calls to unified data access layer
 */

// ============================================================================
// BEFORE: Current implementation (scattered, inconsistent)
// ============================================================================

/*
'use client';
import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/app/lib/supabaseClient';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://127.0.0.1:5001';

export default function SettingsPage() {
  const [mode, setMode] = useState<'summary' | 'detailed'>('summary');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetches summary mode from backend API
  useEffect(() => {
    const fetchMode = async () => {
      try {
        setLoading(true);
        const response = await fetch(`${API_BASE}/get_summary_mode`);
        
        if (!response.ok) {
          throw new Error('Failed to fetch summary mode');
        }
        
        const data = await response.json();
        setMode(data.mode || 'summary');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchMode();
  }, []);

  // Updates summary mode using raw fetch
  const handleModeChange = async (newMode: 'summary' | 'detailed') => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/update_summary_mode`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: newMode }),
      });

      if (!response.ok) {
        throw new Error('Failed to update mode');
      }

      setMode(newMode);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="settings-container">
      <h1>Settings</h1>
      
      {error && <div className="error">{error}</div>}
      
      <div className="setting">
        <label>Summary Mode</label>
        <select 
          value={mode} 
          onChange={(e) => handleModeChange(e.target.value as 'summary' | 'detailed')}
          disabled={loading}
        >
          <option value="summary">Summary</option>
          <option value="detailed">Detailed</option>
        </select>
      </div>
    </div>
  );
}
*/

// ============================================================================
// AFTER: Migrated to unified data access layer
// ============================================================================

'use client';
import { useEffect, useState } from 'react';
import { dataAccess, handleDataAccessError, isDataAccessError } from '@/lib/data-access';

export default function SettingsPage() {
  const [mode, setMode] = useState<'summary' | 'detailed'>('summary');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetches summary mode using unified data access
  useEffect(() => {
    const fetchMode = async () => {
      try {
        setLoading(true);
        // Use dataAccess instead of raw fetch
        const data = await dataAccess.api.get('/get_summary_mode');
        setMode(data.mode || 'summary');
        setError(null);
      } catch (err) {
        // Use unified error handler
        setError(handleDataAccessError(err));
      } finally {
        setLoading(false);
      }
    };

    fetchMode();
  }, []);

  // Updates summary mode using unified data access
  const handleModeChange = async (newMode: 'summary' | 'detailed') => {
    try {
      setLoading(true);
      // Use dataAccess instead of raw fetch
      await dataAccess.api.post('/update_summary_mode', { mode: newMode });
      setMode(newMode);
      setError(null);
    } catch (err) {
      // Use unified error handler
      setError(handleDataAccessError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="settings-container">
      <h1>Settings</h1>

      {error && <div className="error">{error}</div>}

      <div className="setting">
        <label>Summary Mode</label>
        <select
          value={mode}
          onChange={(e) => handleModeChange(e.target.value as 'summary' | 'detailed')}
          disabled={loading}
        >
          <option value="summary">Summary</option>
          <option value="detailed">Detailed</option>
        </select>
      </div>
    </div>
  );
}

// ============================================================================
// MIGRATION DETAILS
// ============================================================================

/**
 * WHAT CHANGED:
 * 
 * 1. IMPORTS
 *    OLD: import { supabaseBrowser } from '@/app/lib/supabaseClient';
 *    NEW: import { dataAccess, handleDataAccessError } from '@/lib/data-access';
 * 
 *    - Removed: supabaseBrowser (not needed for API calls)
 *    - Added: dataAccess (unified layer)
 *    - Added: handleDataAccessError (error utility)
 * 
 * 2. REMOVED HARDCODED URL
 *    OLD: const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://127.0.0.1:5001';
 *    NEW: (No longer needed - handled by dataAccess)
 * 
 *    - The API base URL is now centralized in @/lib/env
 *    - Ensures consistency across the app
 * 
 * 3. FETCH → DATAACCESS.API.GET
 *    OLD: 
 *      const response = await fetch(`${API_BASE}/get_summary_mode`);
 *      if (!response.ok) throw new Error('Failed to fetch');
 *      const data = await response.json();
 *    
 *    NEW:
 *      const data = await dataAccess.api.get('/get_summary_mode');
 * 
 *    - Cleaner, more readable
 *    - Error handling built-in
 *    - Response already parsed
 *    - Handles network errors automatically
 * 
 * 4. ERROR HANDLING
 *    OLD: 
 *      catch (err) {
 *        setError(err instanceof Error ? err.message : 'An error occurred');
 *      }
 *    
 *    NEW:
 *      catch (err) {
 *        setError(handleDataAccessError(err));
 *      }
 * 
 *    - User-friendly messages
 *    - Handles all error types consistently
 *    - Better error classification
 */

/**
 * BENEFITS OF MIGRATION:
 * 
 * ✅ Cleaner code (fewer lines, more readable)
 * ✅ Consistent error handling (all errors handled the same way)
 * ✅ Type-safe API calls
 * ✅ Centralized configuration
 * ✅ Better error messages for users
 * ✅ Easier to test
 * ✅ Less boilerplate
 * ✅ Better caching support
 * ✅ Automatic timeout handling
 */

/**
 * TESTING STEPS:
 * 
 * 1. Verify page loads without errors
 * 2. Check that initial summary mode is fetched
 * 3. Change summary mode and verify API call works
 * 4. Verify error handling (unplug network and test)
 * 5. Check browser console for any warnings
 * 6. Verify .env is being used (not hardcoded URL)
 */
