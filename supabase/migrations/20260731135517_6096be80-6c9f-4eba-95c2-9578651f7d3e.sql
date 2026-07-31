ALTER TABLE public.exercises ADD COLUMN IF NOT EXISTS user_id uuid;
ALTER TABLE public.workout_sets ADD COLUMN IF NOT EXISTS user_id uuid;

ALTER TABLE public.exercises ALTER COLUMN user_id SET DEFAULT auth.uid();
ALTER TABLE public.workout_sets ALTER COLUMN user_id SET DEFAULT auth.uid();

CREATE INDEX IF NOT EXISTS workout_sets_user_id_idx ON public.workout_sets(user_id);
CREATE INDEX IF NOT EXISTS exercises_user_id_idx ON public.exercises(user_id);

DROP POLICY IF EXISTS exercises_public_all ON public.exercises;
DROP POLICY IF EXISTS workout_sets_public_all ON public.workout_sets;

GRANT SELECT ON public.exercises TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.exercises TO authenticated;
GRANT ALL ON public.exercises TO service_role;

GRANT SELECT ON public.workout_sets TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workout_sets TO authenticated;
GRANT ALL ON public.workout_sets TO service_role;

-- exercises: shared read-only catalog, writes restricted to signed-in owners
CREATE POLICY exercises_select_all ON public.exercises
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY exercises_insert_own ON public.exercises
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

CREATE POLICY exercises_update_own ON public.exercises
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY exercises_delete_own ON public.exercises
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- workout_sets: demo rows (no owner) are read-only for everyone; personal rows are private
CREATE POLICY workout_sets_select_demo ON public.workout_sets
  FOR SELECT TO anon, authenticated USING (user_id IS NULL);

CREATE POLICY workout_sets_select_own ON public.workout_sets
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE POLICY workout_sets_insert_own ON public.workout_sets
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

CREATE POLICY workout_sets_update_own ON public.workout_sets
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY workout_sets_delete_own ON public.workout_sets
  FOR DELETE TO authenticated USING (user_id = auth.uid());