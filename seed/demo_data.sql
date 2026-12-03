-- GymFlow demo data (seed).
-- Run AFTER the database migrations (drizzle/migrations). Safe to run many times: it only adds what is missing.
--
-- The migrations already create the first demo rows (6 trainers, demo members Alex Morgan, Sam Lee and
-- Test Low Balance, past and upcoming bookings). This file makes sure the demo is never empty:
--   1) the 3 membership plans exist (Starter, Standard, Pro)
--   2) there are upcoming classes for the next 7 days (class dates in the demo are relative to "now",
--      so after a few days the old ones are in the past and this script adds fresh ones)

-- 1) Membership plans
INSERT INTO public.membership_plans (name, visits_limit, duration_days, price) VALUES
  ('Starter',  4, 30,  60.00),
  ('Standard', 8, 30, 104.00),
  ('Pro',     12, 30, 132.00)
ON CONFLICT (name) DO NOTHING;

-- 2) Upcoming classes. A class is added only if its trainer has no upcoming class with the same title.
WITH demo(trainer, title, category, in_hours, duration, capacity, price, deposit, descr) AS (VALUES
  ('Liam Chen',    'Sunrise Yoga',        'Group Class',       31,  60, 20, 15.00,  5.00, 'Gentle morning flow to wake up the body and focus the mind.'),
  ('Maya Torres',  'HIIT Burn',           'Group Class',       42,  45, 16, 20.00,  5.00, 'High-intensity intervals mixing cardio and bodyweight strength.'),
  ('Ava Patel',    'Spin Cycle',          'Group Class',       56,  45, 24, 16.00,  4.00, 'Energetic indoor cycling ride with climbs, sprints and great music.'),
  ('Jordan Blake', 'Strength 1:1',        'Personal Training', 58,  60,  1, 70.00, 21.00, 'Personal strength session with a fully tailored lifting plan.'),
  ('Marcus Reed',  'Boxing Fundamentals', 'Group Class',       79,  60, 14, 22.00,  5.50, 'Learn stance, footwork and punch combos on pads and bags.'),
  ('Liam Chen',    'Pilates Core',        'Group Class',       89,  50, 15, 19.00,  4.75, 'Mat Pilates focused on core strength, posture and flexibility.'),
  ('Maya Torres',  'CrossFit WOD',        'Group Class',      104,  60, 12, 25.00,  6.25, 'Workout of the day: functional movements at high intensity.'),
  ('Sofia Grant',  'Mobility & Recovery', 'Personal Training',107,  45,  1, 55.00, 16.50, 'One-on-one stretching and mobility work to move pain-free.'),
  ('Sofia Grant',  'Aqua Aerobics',       'Group Class',      129,  45, 18, 14.00,  5.00, 'Low-impact cardio in the pool, easy on the joints.'),
  ('Liam Chen',    'Power Yoga',          'Group Class',      138,  60, 20, 18.00,  4.50, 'Dynamic yoga flow building strength, balance and stamina.'),
  ('Jordan Blake', 'Fat Loss Coaching',   'Personal Training',152,  60,  1, 75.00, 22.50, 'Personal training plus nutrition guidance for sustainable fat loss.'),
  ('Marcus Reed',  'Kickboxing Basics',   'Group Class',      164,  60, 16, 22.00,  9.00, 'Cardio kickboxing combos for beginners, no experience needed.')
)
INSERT INTO public.workouts (trainer_id, title, category, start_time, duration_minutes, capacity, price, deposit_amount, description)
SELECT t.trainer_id, d.title, d.category, now() + make_interval(hours => d.in_hours), d.duration, d.capacity, d.price, d.deposit, d.descr
FROM demo d
JOIN public.trainers t ON t.full_name = d.trainer
WHERE NOT EXISTS (
  SELECT 1 FROM public.workouts w
  WHERE w.trainer_id = t.trainer_id AND w.title = d.title AND w.start_time > now() AND w.cancelled_at IS NULL
);
