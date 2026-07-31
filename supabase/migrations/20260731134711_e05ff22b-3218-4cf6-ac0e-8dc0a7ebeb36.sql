CREATE TABLE public.exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  category text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.exercises TO anon, authenticated;
GRANT ALL ON public.exercises TO service_role;
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;
CREATE POLICY "exercises_public_all" ON public.exercises FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.workout_sets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exercise_id uuid NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
  performed_on date NOT NULL DEFAULT current_date,
  set_number integer NOT NULL DEFAULT 1,
  weight_kg numeric(6,2),
  reps integer,
  duration_min numeric(6,2),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX workout_sets_performed_on_idx ON public.workout_sets (performed_on DESC);
CREATE INDEX workout_sets_exercise_idx ON public.workout_sets (exercise_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workout_sets TO anon, authenticated;
GRANT ALL ON public.workout_sets TO service_role;
ALTER TABLE public.workout_sets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "workout_sets_public_all" ON public.workout_sets FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

INSERT INTO public.exercises (name, category) VALUES
  ('Press Pit Mancuerna','Pit'),
  ('Dominada Assistida','Esquena'),
  ('Jaló al pit','Esquena'),
  ('Rem Mancuerna 1 Mà','Esquena'),
  ('Press Espatlles Mancuerna','Espatlles'),
  ('Estabilització Supraespinós','Espatlles'),
  ('Rotació Supraespinós','Espatlles'),
  ('Triceps press down','Braços'),
  ('Zancada Búlgara','Cames'),
  ('Sentadeta Bosu','Cames'),
  ('Sentadeta + Front Raise','Cames / Espatlles'),
  ('Sentadeta + Press Espatlles','Cames / Espatlles'),
  ('Planxa Abdominal','Core'),
  ('Correr en cinta','Cardio');

INSERT INTO public.workout_sets (exercise_id, performed_on, set_number, weight_kg, reps, duration_min)
SELECT e.id, v.d::date, v.sn, v.w, v.r, v.dur
FROM (VALUES
  ('Planxa Abdominal','2026-07-29',1,NULL::numeric,NULL::integer,2::numeric),
  ('Planxa Abdominal','2026-07-29',2,NULL,NULL,2),
  ('Planxa Abdominal','2026-07-29',3,NULL,NULL,2),
  ('Correr en cinta','2026-07-29',1,NULL,NULL,25),
  ('Triceps press down','2026-07-28',1,17.5,8,NULL),
  ('Triceps press down','2026-07-28',2,17.5,8,NULL),
  ('Triceps press down','2026-07-28',3,17.5,8,NULL),
  ('Press Espatlles Mancuerna','2026-07-28',1,12.5,12,NULL),
  ('Press Espatlles Mancuerna','2026-07-28',2,12.5,11,NULL),
  ('Press Espatlles Mancuerna','2026-07-28',3,12.5,12,NULL),
  ('Press Pit Mancuerna','2026-07-28',1,15,12,NULL),
  ('Press Pit Mancuerna','2026-07-28',2,15,12,NULL),
  ('Press Pit Mancuerna','2026-07-28',3,15,12,NULL),
  ('Dominada Assistida','2026-07-28',1,42.5,8,NULL),
  ('Dominada Assistida','2026-07-28',2,42.5,5,NULL),
  ('Dominada Assistida','2026-07-28',3,42.5,6,NULL),
  ('Sentadeta + Front Raise','2026-07-27',1,5,15,NULL),
  ('Sentadeta + Front Raise','2026-07-27',2,5,15,NULL),
  ('Sentadeta + Front Raise','2026-07-27',3,5,15,NULL),
  ('Sentadeta + Press Espatlles','2026-07-27',1,5,20,NULL),
  ('Sentadeta + Press Espatlles','2026-07-27',2,5,20,NULL),
  ('Sentadeta + Press Espatlles','2026-07-27',3,5,20,NULL),
  ('Zancada Búlgara','2026-07-27',1,24,10,NULL),
  ('Zancada Búlgara','2026-07-27',2,24,10,NULL),
  ('Zancada Búlgara','2026-07-27',3,24,10,NULL),
  ('Jaló al pit','2026-07-23',1,35,10,NULL),
  ('Jaló al pit','2026-07-23',2,30,12,NULL),
  ('Jaló al pit','2026-07-23',3,30,10,NULL),
  ('Rem Mancuerna 1 Mà','2026-07-23',1,15,12,NULL),
  ('Rem Mancuerna 1 Mà','2026-07-23',2,15,12,NULL),
  ('Rem Mancuerna 1 Mà','2026-07-23',3,15,12,NULL),
  ('Estabilització Supraespinós','2026-07-22',1,5,1,1),
  ('Estabilització Supraespinós','2026-07-22',2,5,1,1),
  ('Estabilització Supraespinós','2026-07-22',3,5,1,1),
  ('Sentadeta Bosu','2026-07-22',1,1,20,NULL),
  ('Sentadeta Bosu','2026-07-22',2,1,20,NULL),
  ('Rotació Supraespinós','2026-07-22',1,5,10,NULL),
  ('Rotació Supraespinós','2026-07-22',2,5,10,NULL),
  ('Rotació Supraespinós','2026-07-22',3,5,10,NULL),
  ('Press Pit Mancuerna','2026-07-15',1,12.5,12,NULL),
  ('Press Pit Mancuerna','2026-07-15',2,12.5,12,NULL),
  ('Press Pit Mancuerna','2026-07-15',3,12.5,10,NULL),
  ('Dominada Assistida','2026-07-15',1,45,8,NULL),
  ('Dominada Assistida','2026-07-15',2,45,6,NULL),
  ('Press Espatlles Mancuerna','2026-07-15',1,10,12,NULL),
  ('Press Espatlles Mancuerna','2026-07-15',2,10,12,NULL),
  ('Triceps press down','2026-07-08',1,15,10,NULL),
  ('Triceps press down','2026-07-08',2,15,10,NULL),
  ('Zancada Búlgara','2026-07-08',1,20,10,NULL),
  ('Zancada Búlgara','2026-07-08',2,20,10,NULL),
  ('Correr en cinta','2026-07-08',1,NULL,NULL,20)
) AS v(ex, d, sn, w, r, dur)
JOIN public.exercises e ON e.name = v.ex;