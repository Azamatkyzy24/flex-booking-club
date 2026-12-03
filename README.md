# GymFlow: Gym Booking System

| | |
|---|---|
| Lecture day and time | **Friday 9:00 - 12:00** |
| Team number | 10 |
| Project name | Gym Booking System (GymFlow) |

## Team and contributions

Student IDs only, no names.

| Student ID | GitHub username | My contribution |
|---|---|---|
| 24B031602 | Azamatkyzy24 | Trainer portal and trainer pages with photos; trainer cancels a class with automatic refunds and a message to members; trainer reschedules a class (48-hour rule, members keep their spot or get a refund); AI chat assistant (Gemini with a built-in fallback); demo data scripts for classes and news |
| 24B031699 | beisen-dilnaz | Systems analysis and requirements; member reschedules own booking with deposit transfer and refund protection (14 tests); new colour theme and simpler navigation, with My Bookings, Membership and Wallet inside Profile |
| 24B031595 | aktumar-ablekhan | Architecture and security: waitlist with automatic booking, admin role and row-level security, admin page `/admin`, create session, statistics and CSV reports |
| 24B032158 | kuat-zhibek | Testing and analytics (automated tests, weekly test reports); profile editing, member profile photos; multi-language interface (Kazakh, Russian, English) |
| 24B031599 | Akbota2323 | Data and database: course descriptions and reviews, memberships and single visits, membership upgrade, ER diagram, demo data |

## What the system does

GymFlow is a web application for a gym. Members book group classes and personal training. They pay a deposit from a wallet and pay the rest at reception. Trainers and admins manage the classes.

**Members**
- Register and log in with email and password.
- Browse upcoming workouts, filter them by type and day, and read course descriptions, ratings and reviews.
- Book a class with a deposit from the wallet, or with a membership (nothing to pay).
- Cancel a booking. Cancelling 12 hours or less before the class keeps the deposit.
- Reschedule their own booking to another class.
- Join a waitlist. When a spot is free, the first person with enough money is booked automatically.
- Top up the wallet and see the transaction history.
- Buy a membership (single visit or plan) and upgrade it by paying only the difference.
- Write a review (1 to 5 stars) after a finished class.
- Read news and announcements, see trainer profiles, edit their profile and photo.
- Use the interface in Kazakh, Russian or English.
- Ask the AI chat assistant to suggest classes and trainers by workout type and price.
- See messages at the top of the site when a trainer cancels or reschedules a class, and choose "Keep my spot" or "Refund" for a reschedule.

**Trainers** (page `/trainer`)
- See their own schedule and create classes.
- Cancel a class. Every booked member is refunded automatically.
- Reschedule a class at least 48 hours before it starts, to a day from 1 to 7 days later. Members choose to keep their spot or get a refund.

**Admins** (page `/admin`)
- See the waitlist, the upcoming bookings and the activity log.
- Cancel a booking, remove someone from a waitlist, or promote a waitlisted member now.
- Create new sessions, see statistics and download CSV reports.

**How the rules are kept safe.** All money and booking changes go through PostgreSQL functions (`SECURITY DEFINER`, with row locks), so each change is all-or-nothing and nobody can edit a balance from the browser. Tables are protected with row-level security. See `AGENTS.md` for the project conventions.

**Built with:** TanStack Start (React 19, TypeScript), Tailwind CSS, Supabase (PostgreSQL, Auth, Storage), Vitest.

## Status of the 4 demo components

| Component | Status | What works | What is not done yet |
|---|---|---|---|
| 5+ functions | Works | Booking with deposit, cancellation with the 12-hour rule, waitlist auto-booking, member and trainer rescheduling, trainer cancellation with refunds, wallet, memberships and upgrade, reviews, news, profile with photo, AI assistant | |
| Multi-language | Partly | Switcher for Kazakh, Russian and English; home, workouts, login, register, wallet, bookings list, profile and menu are translated, with correct Russian plural forms and dates | Admin page, trainer pages, news, membership page and booking pages are still English; the AI assistant window is English |
| Search | Partly | Trainers: text search by name, specialty or title, plus expertise tags. Workouts: filter by type and day. News: filter by category. The AI assistant finds classes by workout type and price | No text search on the workouts page and no search across the whole site |
| Admin panel | Works | `/admin`: waitlist, upcoming bookings, activity log, create session, statistics, two CSV reports | The admin page is English only |

## How to run

You need **Node.js 22 or newer** and npm.

```bash
git clone https://github.com/Azamatkyzy24/flex-booking-club.git
cd flex-booking-club
npm install
npm run dev
```

Open http://localhost:8080.

- **Database.** Copy `.env.example` to `.env` (`cp .env.example .env`, on Windows `copy .env.example .env`). It already contains the public URL and the public (publishable) key of the team's Supabase project, so the app works straight after `npm install`. There are no passwords or private keys in the repository, and `.env` itself is ignored by git.
- **Accounts.** Passwords are not stored in the repository. Register a new account on the site. To log in as a trainer, register with the email of a trainer from the database (for example `liam.chen@gymflow.example`); the trainer role is linked automatically. A user becomes an admin only when the team adds the role in the database (SQL in `seed/README (1).md`). Demo admin and trainer accounts are not stored here.
- **Demo data.** See `seed/README (1).md`. The scripts `seed/seed_trainer_classes.sql` (30 classes that match each trainer's specialty, until 26 Dec 2026) and `seed/seed_news.sql` (8 news items) are run in the Supabase SQL Editor and can be run again safely.
- **Tests and build.** `npm test` runs 132 automated tests in 10 files. `npm run build` makes the production build.
- **AI assistant (optional).** It works without any key, using built-in matching. For real AI answers, create the file `.env.local` (it is ignored by git) with `GEMINI_API_KEY=your-key`, then restart `npm run dev`.

## Known limitations

- **Building a new database.** The files in `drizzle/migrations/` record every change to our database, and we run them in the Supabase SQL Editor. On an empty Supabase project they do not build the whole database by themselves: a few base objects (the `user_roles` table, the `members.user_id` column and the `current_member_id()` function) were created by Lovable Cloud before the first migration file. Use the team's Supabase project (the values in `.env.example`) to run the system.
- No real payment provider is connected. Wallet top-up is for demonstration.
- Messages about trainer cancellations and reschedules appear within about a minute (the page checks every 60 seconds). There are no email or SMS notifications.
- The translations are not finished (see the table above).

## Project structure

| Folder or file | What is in it |
|---|---|
| `src/` | The code: pages in `src/routes`, components in `src/components`, logic and tests in `src/lib` |
| `drizzle/migrations/` | Database changes (tables, functions, rules) |
| `seed/` | Demo data |
| `docs/` | Aim and objectives, competitor analysis, SWOT, use-case diagram, ER diagram |
| `AI_USAGE.md` | Which AI tools we used, for what, and what we checked or changed |
| `.env.example` | The environment variables, without secrets |