-- GymFlow: classes for each of the 6 trainers that match their specialty, 24 Nov - 26 Dec 2026 (5 per trainer, 30 in total).
--   Maya Torres  = HIIT & CrossFit          Liam Chen   = Yoga & Pilates      Jordan Blake = Strength & Fat Loss
--   Ava Patel    = Indoor Cycling           Marcus Reed = Boxing              Sofia Grant  = Mobility & Recovery
-- Run in the Supabase SQL Editor of the team project. Safe to run again, and safe if you already ran the OLD version:
--   a class that already exists at the same trainer + start time is renamed/updated instead of duplicated.
--   Price, length and capacity of an existing class are only changed when nobody has booked it yet.
-- Times are Almaty time (UTC+5).

DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT t.trainer_id, v.title, v.category, (v.local_start::timestamp AT TIME ZONE 'Asia/Almaty') AS start_ts,
           v.dur, v.cap, v.price, v.dep, v.descr
    FROM (VALUES
      -- Maya Torres: HIIT & CrossFit
      ('Maya Torres',  'CrossFit WOD',            'Group Class',       '2026-11-28 09:00', 60, 14, 10, 5, 'High-intensity workout of the day: functional movements, weights and cardio, scaled to your level.'),
      ('Maya Torres',  'HIIT Burn',               'Group Class',       '2026-12-07 19:30', 45, 16, 10, 5, 'Short, intense intervals to burn calories and build endurance. Cardio and sweat, all levels.'),
      ('Maya Torres',  'Personal HIIT Coaching',  'Personal Training', '2026-12-16 12:00', 60,  1, 30, 10, 'One-to-one HIIT and conditioning session built around your goals and fitness level.'),
      ('Maya Torres',  'CrossFit WOD',            'Group Class',       '2026-12-19 10:00', 60, 14, 10, 5, 'High-intensity workout of the day: functional movements, weights and cardio, scaled to your level.'),
      ('Maya Torres',  'HIIT Burn',               'Group Class',       '2026-12-23 07:00', 45, 16, 10, 5, 'Short, intense intervals to burn calories and build endurance. Cardio and sweat, all levels.'),
      -- Liam Chen: Yoga & Pilates
      ('Liam Chen',    'Morning Yoga Flow',       'Group Class',       '2026-11-26 07:00', 45, 15,  8, 4, 'A gentle morning yoga flow to wake up the body, improve flexibility and calm the mind.'),
      ('Liam Chen',    'Pilates Mat Basics',      'Group Class',       '2026-12-04 18:30', 50, 15,  8, 4, 'Mat Pilates for core strength, posture and balance. Slow, controlled and beginner friendly.'),
      ('Liam Chen',    'Personal Yoga and Pilates','Personal Training','2026-12-14 11:00', 60,  1, 30, 10, 'One-to-one yoga or Pilates session: stretching, breathing and posture, tailored to you.'),
      ('Liam Chen',    'Vinyasa Flow',            'Group Class',       '2026-12-19 09:00', 60, 15,  8, 4, 'A flowing yoga class linking breath and movement for flexibility, balance and relaxation.'),
      ('Liam Chen',    'Restorative Yoga',        'Group Class',       '2026-12-22 19:00', 60, 14,  8, 4, 'A slow, relaxing yoga class with long holds and deep stretching. Ideal for stress relief and recovery.'),
      -- Jordan Blake: Strength & Fat Loss
      ('Jordan Blake', 'Strength Foundations',    'Group Class',       '2026-11-25 18:00', 60, 12, 10, 5, 'Learn the main lifts with good technique and build strength step by step with barbells and dumbbells.'),
      ('Jordan Blake', 'Fat Loss Circuit',        'Group Class',       '2026-12-03 19:00', 45, 14, 10, 5, 'A full-body circuit mixing weights and cardio to burn fat and build lean muscle.'),
      ('Jordan Blake', 'Personal Strength Session','Personal Training','2026-12-12 10:00', 60,  1, 30, 10, 'One-to-one strength training with a plan built around your goals: muscle, strength or fat loss.'),
      ('Jordan Blake', 'Strength Foundations',    'Group Class',       '2026-12-17 18:30', 60, 12, 10, 5, 'Learn the main lifts with good technique and build strength step by step with barbells and dumbbells.'),
      ('Jordan Blake', 'Fat Loss Circuit',        'Group Class',       '2026-12-26 11:00', 45, 14, 10, 5, 'A full-body circuit mixing weights and cardio to burn fat and build lean muscle.'),
      -- Ava Patel: Indoor Cycling
      ('Ava Patel',    'Morning Spin',            'Group Class',       '2026-11-24 07:30', 45, 15, 10, 5, 'Music-led indoor cycling to start the day: steady rides, hills and sprints at your own pace.'),
      ('Ava Patel',    'Power Ride Intervals',    'Group Class',       '2026-12-02 18:30', 50, 15, 10, 5, 'Interval cycling with hard efforts and recovery to build cardio fitness and power.'),
      ('Ava Patel',    'Endurance Ride',          'Group Class',       '2026-12-11 07:30', 60, 12, 12, 6, 'A longer, steady cycling session to build stamina and aerobic endurance.'),
      ('Ava Patel',    'Power Ride Intervals',    'Group Class',       '2026-12-16 18:30', 50, 15, 10, 5, 'Interval cycling with hard efforts and recovery to build cardio fitness and power.'),
      ('Ava Patel',    'Weekend Spin',            'Group Class',       '2026-12-20 09:30', 60, 12, 12, 6, 'A relaxed weekend spin class with great music. Good for all levels.'),
      -- Marcus Reed: Boxing
      ('Marcus Reed',  'Boxing Fundamentals',     'Group Class',       '2026-11-27 08:00', 45, 12, 10, 5, 'Learn the basics of boxing: stance, jab, cross and footwork. No experience needed.'),
      ('Marcus Reed',  'Boxing Conditioning',     'Group Class',       '2026-12-05 10:00', 60, 12, 10, 5, 'Pad work, bag work and conditioning drills for cardio, coordination and punching power.'),
      ('Marcus Reed',  'Personal Boxing Session', 'Personal Training', '2026-12-15 17:00', 60,  1, 30, 10, 'One-to-one boxing coaching on technique, combinations and fitness.'),
      ('Marcus Reed',  'Boxing Fundamentals',     'Group Class',       '2026-12-10 19:00', 45, 12, 10, 5, 'Learn the basics of boxing: stance, jab, cross and footwork. No experience needed.'),
      ('Marcus Reed',  'Boxing Conditioning',     'Group Class',       '2026-12-21 18:00', 60, 12, 10, 5, 'Pad work, bag work and conditioning drills for cardio, coordination and punching power.'),
      -- Sofia Grant: Mobility & Recovery
      ('Sofia Grant',  'Mobility Flow',           'Group Class',       '2026-11-30 18:30', 50, 15,  8, 4, 'Gentle mobility and stretching to loosen stiff joints, improve flexibility and move better.'),
      ('Sofia Grant',  'Recovery and Stretch',    'Group Class',       '2026-12-09 18:00', 50, 14,  8, 4, 'A calm recovery session with foam rolling and stretching to relax tired muscles after hard training.'),
      ('Sofia Grant',  'Personal Mobility Session','Personal Training','2026-12-18 16:00', 60,  1, 30, 10, 'One-to-one mobility and recovery work for stiffness, posture or getting back after an injury.'),
      ('Sofia Grant',  'Mobility Flow',           'Group Class',       '2026-12-12 10:00', 50, 15,  8, 4, 'Gentle mobility and stretching to loosen stiff joints, improve flexibility and move better.'),
      ('Sofia Grant',  'Recovery and Stretch',    'Group Class',       '2026-12-23 18:30', 50, 14,  8, 4, 'A calm recovery session with foam rolling and stretching to relax tired muscles after hard training.')
    ) AS v(trainer_name, title, category, local_start, dur, cap, price, dep, descr)
    JOIN public.trainers t ON t.full_name = v.trainer_name
  LOOP
    UPDATE public.workouts w SET
      title = r.title,
      description = r.descr,
      duration_minutes = CASE WHEN EXISTS (SELECT 1 FROM public.bookings b WHERE b.workout_id = w.workout_id) THEN w.duration_minutes ELSE r.dur END,
      capacity         = CASE WHEN EXISTS (SELECT 1 FROM public.bookings b WHERE b.workout_id = w.workout_id) THEN w.capacity ELSE r.cap END,
      price            = CASE WHEN EXISTS (SELECT 1 FROM public.bookings b WHERE b.workout_id = w.workout_id) THEN w.price ELSE r.price END,
      deposit_amount   = CASE WHEN EXISTS (SELECT 1 FROM public.bookings b WHERE b.workout_id = w.workout_id) THEN w.deposit_amount ELSE r.dep END
    WHERE w.trainer_id = r.trainer_id AND w.start_time = r.start_ts;

    IF NOT FOUND THEN
      INSERT INTO public.workouts (trainer_id, title, description, category, start_time, duration_minutes, capacity, price, deposit_amount)
      VALUES (r.trainer_id, r.title, r.descr, r.category, r.start_ts, r.dur, r.cap, r.price, r.dep);
    END IF;
  END LOOP;
END $$;

-- Check: every trainer should show 5 classes (upcoming_classes counts only classes that have not started yet)
SELECT t.full_name, t.specialty, count(*) AS classes_in_script_range,
       count(*) FILTER (WHERE w.start_time > now()) AS upcoming_classes
FROM public.workouts w JOIN public.trainers t USING (trainer_id)
WHERE w.start_time >= '2026-11-24 00:00+05' AND w.start_time < '2026-12-27 00:00+05'
GROUP BY t.full_name, t.specialty ORDER BY t.full_name;
