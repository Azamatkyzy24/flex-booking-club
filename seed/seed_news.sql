-- GymFlow: sample news for the News page (2 per category). Run in the Supabase SQL Editor. Safe to run twice.
-- is_important = true  -> shown as an "Important" badge and in the banner on the home page (newest one).
-- is_demo = false      -> hides the "Demo announcement" label.

INSERT INTO public.announcements (title, description, details, category, publication_date, event_date, is_important, is_published, is_demo)
SELECT v.title, v.description, v.details, v.category, v.pub::timestamptz, v.ev::timestamptz, v.imp, true, false
FROM (VALUES
  -- Gym Updates
  ('New trainer portal is live',
   'Trainers can now log in, manage their schedule and see their bookings.',
   'Our trainers now have their own dashboard. They can create new classes, check who is booked, read member reviews and update their public profile. If your trainer changes anything about a class, you will see it in your bookings.',
   'Gym Updates', '2026-11-19 09:00+05', NULL, false),
  ('Extended opening hours in December',
   'We are open until 23:00 on weekdays from 1 December.',
   'To make it easier to train after work and study, the gym will stay open until 23:00 from Monday to Friday during December. Weekend hours stay the same.',
   'Gym Updates', '2026-11-18 12:00+05', NULL, false),

  -- Workout Cancellations
  ('What happens if a trainer cancels a class',
   'You get your deposit back automatically and we tell you straight away.',
   'If a trainer has to cancel a class you booked, your booking is cancelled and your deposit is refunded to your wallet immediately. You will see a message at the top of the site. If you were on the waiting list, you are simply removed from it. You are never charged for a class that does not take place.',
   'Workout Cancellations', '2026-11-19 10:00+05', NULL, true),
  ('Holiday schedule: classes on 31 December',
   'No group classes on 31 December and 1 January.',
   'Group classes will not run on 31 December and 1 January. Existing bookings for these dates will be cancelled and refunded automatically. Regular classes continue from 2 January.',
   'Workout Cancellations', '2026-11-17 15:00+05', '2026-12-31 00:00+05', false),

  -- Upcoming Events
  ('Winter Challenge: 4 weeks, 12 classes',
   'Join the community challenge from 1 to 28 December.',
   'Attend 12 classes between 1 and 28 December and collect your Winter Challenge badge. All trainers take part, and the top three most active members will win a free month of membership. Sign up at the front desk or just start booking.',
   'Upcoming Events', '2026-11-16 11:00+05', '2026-12-01 09:00+05', false),
  ('Open day with all trainers',
   'Meet the team and try free 20-minute taster sessions.',
   'Bring a friend to our open day on 12 December. Every trainer will run short taster sessions, and you can ask about personal training plans. Entry is free for members and their guests.',
   'Upcoming Events', '2026-11-15 10:00+05', '2026-12-12 11:00+05', false),

  -- Special Offers
  ('Bring a friend: first class free',
   'Invite a friend and they train free on their first visit.',
   'Every member can invite one friend per month. Your friend''s first group class is free, and you get a $5 credit in your wallet when they join.',
   'Special Offers', '2026-11-14 09:00+05', NULL, false),
  ('Top up $50, get $5 extra',
   'A small bonus for topping up your wallet in December.',
   'Between 1 and 31 December, every wallet top-up of $50 or more earns a $5 bonus. The bonus is added automatically and can be used for any class deposit.',
   'Special Offers', '2026-11-13 09:00+05', '2026-12-31 23:59+05', false)
) AS v(title, description, details, category, pub, ev, imp)
WHERE NOT EXISTS (SELECT 1 FROM public.announcements a WHERE a.title = v.title);

SELECT category, count(*) FROM public.announcements GROUP BY category ORDER BY category;
