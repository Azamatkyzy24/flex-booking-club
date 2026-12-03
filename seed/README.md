# seed/ — GymFlow demo data

This folder holds the demo data used to show the system.

| File | What it does |
|---|---|
| `demo_data.sql` | Adds the 3 membership plans and upcoming classes for the next 7 days. Safe to run many times: it only adds what is missing. |
| `seed_trainer_classes.sql` | Gives each trainer classes that match their specialty (30 classes). Safe to run many times. |
| `seed_news.sql` | Adds 8 announcements for the news section. |

## What the demo contains

The database migrations (`drizzle/migrations`) already create the first demo rows:

- 6 trainers (Maya Torres, Liam Chen, Jordan Blake, Ava Patel, Marcus Reed, Sofia Grant)
- demo members: Alex Morgan (wallet $85), Sam Lee (wallet $100), Test Low Balance (wallet $2, used to test "insufficient funds")
- past and upcoming classes (group classes and personal training), bookings and wallet transactions
- one demo review, news and announcements

`demo_data.sql` tops this up. Class dates in the demo are relative to "now", so after a few days the first classes are in the past; run the file again to get fresh upcoming classes.

## How to load it

1. Use the team's Supabase project (see `.env.example`). The migrations in `drizzle/migrations` are already applied there. They cannot rebuild the database on an empty Supabase project, because a few base objects (`user_roles`, `members.user_id`, `current_member_id()`) were created by Lovable Cloud before migration `0000`.
2. Supabase → SQL Editor → New query → paste the content of `seed/demo_data.sql` → Run.
3. Check: Table Editor → `membership_plans` has 3 rows (Starter, Standard, Pro) and `workouts` has classes in the future.

## Demo accounts

Passwords are not stored in the repository. To get a demo account, open the site, choose Register and create a user; the sign-up creates the matching member automatically.

To make a user an admin, run this in the SQL Editor (replace the e-mail with the e-mail of the registered user):

```sql
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin' FROM auth.users WHERE email = 'your-email@example.com'
ON CONFLICT DO NOTHING;
```