import { createServerFn } from '@tanstack/react-start';
import { createAppSupabaseAdmin } from './auth.server';

export const checkEmailExists = createServerFn({ method: 'POST' })
  .inputValidator((data: { email: string }) => data)
  .handler(async ({ data }) => {
    const email = data.email.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      return { exists: false };
    }

    const supabaseAdmin = createAppSupabaseAdmin();

    const { data: users, error } = await supabaseAdmin.auth.admin.listUsers({
      page: 1,
      perPage: 1,
    });

    if (error) {
      console.error('[checkEmailExists] error:', error.message);
      return { exists: false };
    }

    const exists = users.users.some((u) => u.email?.toLowerCase() === email);
    return { exists };
  });
