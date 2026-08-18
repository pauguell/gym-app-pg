import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith('sb_publishable_') || value.startsWith('sb_secret_');
}

function createSupabaseFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== 'undefined' && input instanceof Request ? input.headers : undefined,
    );

    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }

    if (isNewSupabaseApiKey(supabaseKey) && headers.get('Authorization') === `Bearer ${supabaseKey}`) {
      headers.delete('Authorization');
    }

    headers.set('apikey', supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

export function createAppSupabaseAdmin() {
  const url = process.env['APP_SUPABASE_URL'];
  const key = process.env['APP_SUPABASE_SERVICE_ROLE_KEY'];

  if (!url || !key) {
    const missing = [
      ...(!url ? ['APP_SUPABASE_URL'] : []),
      ...(!key ? ['APP_SUPABASE_SERVICE_ROLE_KEY'] : []),
    ];
    throw new Error(`Missing app Supabase environment variable(s): ${missing.join(', ')}`);
  }

  return createClient<Database>(url, key, {
    global: { fetch: createSupabaseFetch(key) },
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
