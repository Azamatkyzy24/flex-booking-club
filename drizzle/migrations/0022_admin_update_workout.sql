-- Admin can edit an upcoming session (title, type, time, length, capacity, price, deposit, description).
-- Rules (all inside the function, with a lock on the workout row so it cannot clash with a booking):
--   * admins only; only upcoming, not cancelled workouts
--   * capacity can never go below the number of active bookings
--   * if the workout already has bookings, only title, description and capacity may change
--     (members already paid for the old time, type and price; use cancel or trainer reschedule instead)
--   * the trainer cannot get two overlapping workouts
-- A higher capacity automatically promotes people from the waitlist (trigger from migration 0009).

CREATE OR REPLACE FUNCTION public.admin_update_workout(
  p_workout_id bigint, p_title text, p_category text, p_start timestamptz, p_duration integer,
  p_capacity integer, p_price numeric, p_deposit numeric, p_description text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  w public.workouts;
  t text := btrim(COALESCE(p_title, ''));
  taken int;
  new_desc text := NULLIF(btrim(COALESCE(p_description, '')), '');
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admins only.'; END IF;

  SELECT * INTO w FROM public.workouts WHERE workout_id = p_workout_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Workout not found.'; END IF;
  IF w.cancelled_at IS NOT NULL THEN RAISE EXCEPTION 'This workout was cancelled and cannot be edited.'; END IF;
  IF w.start_time <= now() THEN RAISE EXCEPTION 'Only upcoming workouts can be edited.'; END IF;

  IF char_length(t) < 3 OR char_length(t) > 80 THEN RAISE EXCEPTION 'Title must be 3-80 characters.'; END IF;
  IF p_category NOT IN ('Group Class', 'Personal Training') THEN RAISE EXCEPTION 'Choose Group Class or Personal Training.'; END IF;
  IF p_start IS NULL THEN RAISE EXCEPTION 'Pick a start time.'; END IF;
  IF p_duration IS NULL OR p_duration < 15 OR p_duration > 240 THEN RAISE EXCEPTION 'Duration must be 15-240 minutes.'; END IF;
  IF p_capacity IS NULL OR p_capacity < 1 OR p_capacity > 50 THEN RAISE EXCEPTION 'Capacity must be 1-50.'; END IF;
  IF p_price IS NULL OR p_price <= 0 OR p_price > 500 THEN RAISE EXCEPTION 'Price must be above 0 and at most 500.'; END IF;
  IF p_deposit IS NULL OR p_deposit < 0 OR p_deposit > p_price THEN RAISE EXCEPTION 'Deposit must be between 0 and the price.'; END IF;
  IF char_length(COALESCE(p_description, '')) > 500 THEN RAISE EXCEPTION 'Description must be 500 characters or fewer.'; END IF;

  SELECT count(*) INTO taken FROM public.bookings WHERE workout_id = p_workout_id AND status <> 'cancelled';
  IF p_capacity < taken THEN
    RAISE EXCEPTION 'Capacity cannot be lower than the % active booking(s).', taken;
  END IF;

  IF taken > 0 AND (
       p_category IS DISTINCT FROM w.category
    OR date_trunc('minute', p_start) IS DISTINCT FROM date_trunc('minute', w.start_time)
    OR p_duration IS DISTINCT FROM w.duration_minutes
    OR p_price IS DISTINCT FROM w.price
    OR p_deposit IS DISTINCT FROM w.deposit_amount
  ) THEN
    RAISE EXCEPTION 'This workout already has bookings: only title, description and capacity can change. Cancel the bookings first, or ask the trainer to reschedule.';
  END IF;

  IF date_trunc('minute', p_start) IS DISTINCT FROM date_trunc('minute', w.start_time) AND p_start <= now() THEN
    RAISE EXCEPTION 'Start time must be in the future.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.workouts o
    WHERE o.trainer_id = w.trainer_id AND o.workout_id <> w.workout_id AND o.cancelled_at IS NULL
      AND o.start_time < p_start + make_interval(mins => p_duration)
      AND o.start_time + make_interval(mins => o.duration_minutes) > p_start
  ) THEN RAISE EXCEPTION 'This trainer already has a workout at that time.'; END IF;

  UPDATE public.workouts
     SET title = t, category = p_category, start_time = p_start, duration_minutes = p_duration,
         capacity = p_capacity, price = p_price, deposit_amount = p_deposit, description = new_desc
   WHERE workout_id = p_workout_id;

  INSERT INTO public.audit_log (member_id, action, details)
    VALUES (NULL, 'admin_update_workout', 'workout ' || p_workout_id || ', by ' || auth.uid());
END
$function$;

REVOKE ALL ON FUNCTION public.admin_update_workout(bigint, text, text, timestamptz, integer, integer, numeric, numeric, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_workout(bigint, text, text, timestamptz, integer, integer, numeric, numeric, text) TO authenticated;

NOTIFY pgrst, 'reload schema';
