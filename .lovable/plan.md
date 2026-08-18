# Millorar la pàgina inicial d'accés

## Objectiu
Eliminar la pantalla intermèdia "Entra al teu entrenament" i fer que, sense sessió, la primera pantalla sigui directament "Accedeix al teu compte". A més, arreglar l'inici de sessió amb Google perquè funcioni amb la teva base de dades pròpia.

## 1. Eliminar la pantalla intermèdia
A `src/routes/index.tsx`, quan no hi ha usuari, ara es mostra una pàgina amb el títol "Entra al teu entrenament" i un botó "Iniciar sessió".

Canvi: substituir aquest bloc per una redirecció automàtica a `/auth`. Així, qui entri sense sessió veurà directament el formulari d'accés. Mentre es comprova la sessió es manté l'skeleton actual (evita parpelleigs).

## 2. Google amb la teva base de dades (problema detectat)
Actualment el botó "Continuar amb Google" utilitza el broker d'OAuth de Lovable Cloud (`lovable.auth.signInWithOAuth`). Aquest broker crea la sessió al projecte de Lovable Cloud, **no** al teu projecte de Supabase propi, que és on ara viuen els teus exercicis i sèries. Per tant, tal com està, entrar amb Google no et donarà accés a les teves dades.

Canvi: fer servir el client del teu projecte:

```ts
await supabase.auth.signInWithOAuth({
  provider: "google",
  options: { redirectTo: window.location.origin },
});
```

Amb això la sessió es crea al teu projecte i és la mateixa que fa servir l'app per llegir/escriure dades.

### Pas que has de fer tu (imprescindible)
Al teu propi projecte de Supabase (hi tens accés al dashboard):
1. Authentication → Providers → Google → activar-lo.
2. Enganxar el Client ID i Client Secret d'un OAuth Client de Google Cloud.
3. A Google Cloud, afegir com a "Authorized redirect URI" la callback URL que mostra Supabase (`https://<el-teu-projecte>.supabase.co/auth/v1/callback`).
4. A Supabase → Authentication → URL Configuration, afegir a "Redirect URLs":
   - `https://gym-app-pg.lovable.app`
   - la URL de preview de Lovable

Sense aquests passos, Google retornarà l'error "Unsupported provider".

## Fitxers afectats
- `src/routes/index.tsx` — redirecció a `/auth` quan no hi ha sessió; eliminar el bloc de la pantalla intermèdia.
- `src/routes/auth.tsx` — canviar la funció de Google al client del teu Supabase; treure la dependència del broker de Lovable en aquest botó.

## Comprovació
- Sense sessió → l'app va directa a "Accedeix al teu compte".
- Tancar sessió → torna directament a la pantalla d'accés.
- Login amb correu → segueix funcionant igual.
- Login amb Google → un cop configurat el proveïdor al teu projecte, ha d'entrar i mostrar els teus registres.
