import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

// Client for the user's own Supabase project.
const SUPABASE_URL =
  import.meta.env['VITE_APP_SUPABASE_URL'] || process.env['APP_SUPABASE_URL'];
const SUPABASE_KEY =
  import.meta.env['VITE_APP_SUPABASE_PUBLISHABLE_KEY'] ||
  process.env['APP_SUPABASE_PUBLISHABLE_KEY'];

function isNewApiKey(value: string): boolean {
  return value.startsWith('sb_publishable_') || value.startsWith('sb_secret_');
}

function supabaseFetch(key: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== 'undefined' && input instanceof Request ? input.headers : undefined,
    );
    if (init?.headers) {
      new Headers(init.headers).forEach((value, name) => headers.set(name, value));
    }
    if (isNewApiKey(key) && headers.get('Authorization') === `Bearer ${key}`) {
      headers.delete('Authorization');
    }
    headers.set('apikey', key);
    return fetch(input, { ...init, headers });
  };
}

function createAppClient() {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    throw new Error('Missing VITE_APP_SUPABASE_URL / VITE_APP_SUPABASE_PUBLISHABLE_KEY');
  }
  return createClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
    global: { fetch: supabaseFetch(SUPABASE_KEY) },
    auth: {
      storage: typeof window !== 'undefined' ? localStorage : undefined,
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}

let _client: ReturnType<typeof createAppClient> | undefined;

export const supabase = new Proxy({} as ReturnType<typeof createAppClient>, {
  get(_, prop, receiver) {
    if (!_client) _client = createAppClient();
    return Reflect.get(_client, prop, receiver);
  },
});
