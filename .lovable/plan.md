# Comprovar usuari existent abans del signup

## Objectiu
Quan un usuari intenti crear un compte nou, l'aplicació ha de comprovar si el correu ja està registrat. Si ja existeix, mostrar un popup/toast d'error en català: "Aquest usuari ja està registrat".

## Estat actual
`src/routes/auth.tsx` crida `supabase.auth.signUp()` directament sense comprovar prèviament si el correu existeix.

## Canvis a fer

### 1. Secret de clau de servei
- Afegir `APP_SUPABASE_SERVICE_ROLE_KEY` com a secret del projecte (clau de servei del projecte Supabase propi de l'usuari).
- Aquesta clau només s'utilitzarà en funcions de servidor; mai al navegador.

### 2. Funció de servidor per comprovar existència
- Crear `src/lib/auth.functions.ts`.
- Exportar `checkEmailExists(email)` com a `createServerFn`.
- Dins del handler, carregar `@/integrations/supabase/client.server` (supabaseAdmin) de forma dinàmica per evitar filtrar la clau al client.
- Utilitzar `supabaseAdmin.auth.admin.getUserByEmail(email)`.
- Retornar `{ exists: boolean }`.

### 3. Actualitzar el flux de signup
- Modificar `src/routes/auth.tsx`.
- Abans de cridar `supabase.auth.signUp()`, cridar `checkEmailExists({ data: { email } })`.
- Si `exists === true`, mostrar `toast.error("Aquest usuari ja està registrat")` i aturar el procés.
- Si no existeix, continuar amb el `signUp` habitual.

### 4. Proves
- Intentar crear un compte amb un correu ja registrat → ha de sortir el toast d'error.
- Crear un compte amb un correu nou → ha de funcionar com abans.

## Fitxers afectats
- `src/lib/auth.functions.ts` (nou)
- `src/routes/auth.tsx`
- Secrets: `APP_SUPABASE_SERVICE_ROLE_KEY`

## Notes de seguretat
- La funció de comprovació és un endpoint públic; no fa cap escriptura, només consulta `auth.users` via admin.
- No es filtrarà informació extra (com ara IDs o metadades); només es retorna un booleà.
- El missatge d'error és explícit perquè l'usuari ho ha demanat, tot i que això pot facilitar l'enumeració de correus.