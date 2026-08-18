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

    let page = 1;
    const perPage = 1000;
    while (true) {
      const { data: pageData, error } = await supabaseAdmin.auth.admin.listUsers({
        page,
        perPage,
      });

      if (error) {
        console.error('[checkEmailExists] error:', error.message);
        return { exists: false };
      }

      if (pageData.users.some((u) => u.email?.toLowerCase() === email)) {
        return { exists: true };
      }

      if (pageData.users.length < perPage) {
        return { exists: false };
      }

      page += 1;
    }
  });
