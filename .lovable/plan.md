# Pla: Migrar l’app a un Supabase propi

## Objectiu
Deixar de dependre del backend de Lovable Cloud i fer que l’app apunti a un projecte Supabase gestionat per tu, conservant l’historial d’entrenaments i exercicis.

## Abans de començar: advertència important
Desconnectar Lovable Cloud és **irreversible** i esborra totes les dades del backend de Lovable Cloud (base de dades, storage, funcions). Per això el pla inclou una fase de migració i verificació **abans** de desconnectar.

## Passos del pla

### 1. Crear el projecte Supabase propi
- Crear un projecte nou a [supabase.com](https://supabase.com) (o la teva instància self-hosted).
- Copiar i guardar de forma segura:
  - **Project URL** (ex: `https://xxxx.supabase.co`)
  - **Anon / Publishable key**
  - **Service Role key** (mai al frontend)

### 2. Extreure l’esquema i les dades actuals de Lovable Cloud
- Exportar l’estructura de les taules `exercises` i `workout_sets`.
- Exportar les files existents (exercicis i sèries) en format segur (CSV/JSON).
- Verificar que els `user_id` de les files existents es mantenen o es reassignen correctament al nou projecte.

### 3. Recrear l’esquema al nou Supabase
- Crear les taules `exercises` i `workout_sets` amb les mateixes columnes i claus foranes.
- Afegir `GRANT` explícits per a `authenticated` i `service_role`.
- Activar RLS i recrear les polítiques per operació (SELECT/INSERT/UPDATE/DELETE) vinculades a `auth.uid()`.
- Afegir trigger `update_updated_at_column` si cal.

### 4. Importar les dades
- Inserir els exercicis i les sèries exportats al nou Supabase.
- Assegurar que els `user_id` coincideixen amb els usuaris creats al nou auth (si cal, recrear l’usuari `pauguell@gmail.com` o reassignar).

### 5. Configurar l’autenticació
- Al nou Supabase, activar **Email & Password**.
- Opcionalment habilitar confirmació per correu; si es vol login immediat després del registre, configurar `auto_confirm_email`.
- **No** configurar Google OAuth (segons la teva resposta).

### 6. Actualitzar el codi de l’app
- Canviar les variables d’entorn del projecte:
  - `SUPABASE_URL`, `VITE_SUPABASE_URL`
  - `SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PUBLISHABLE_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `SUPABASE_PROJECT_ID`, `VITE_SUPABASE_PROJECT_ID`
- Actualitzar `supabase/config.toml` amb el nou `project_id`.
- Verificar que els fitxers auto-generats de `src/integrations/supabase/` no cal reescriure’ls (llegeixen les variables d’entorn).

### 7. Provar l’app contra el nou Supabase
- Fer build i comprovar que no hi ha errors de connexió.
- Provar login amb email/contrasenya.
- Provar consulta, creació i eliminació d’exercicis i sèries.
- Verificar que les dades migrades es veuen correctament.

### 8. Desconnectar Lovable Cloud (només després de la verificació)
- Anar a Cloud → Advanced → Disconnect.
- Confirmar que tot funciona amb el Supabase propi.

## Entregables
- Projecte Supabase propi configurat.
- Dades històriques migrades.
- Variables d’entorn actualitzades.
- App funcional amb el nou backend.

## Pregunta pendent
Per començar, necessito que creïs el projecte Supabase propi i m’enviïs (de forma segura) les tres claus: **URL**, **Anon/Publishable key** i **Service Role key**. Quan les tinguis, continuo amb la migració.
