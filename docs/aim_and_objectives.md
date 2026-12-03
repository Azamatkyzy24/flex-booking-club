# Aim and objectives

## Aim

Build a web application where gym members can find and book group classes and personal sessions online, and where trainers and admins can manage the schedule, without double bookings or money errors.

## Problem

Many gyms still take bookings by phone, messengers or paper lists. This causes full classes that are overbooked, empty spots nobody can fill, unclear deposits and refunds, and no overview for the admin.

## Objectives

1. **Booking.** Members can browse and filter classes (by trainer, type, date) and book a spot. A class can never be booked above its capacity.
2. **Money rules in one place.** Deposits, refunds and memberships are handled only by server-side database functions with row locks, so two people cannot take the last spot or be charged twice.
3. **Waitlist.** If a class is full, a member can join a waitlist and is promoted automatically when a spot is freed.
4. **Cancel and reschedule.** Members can cancel or move a booking. Trainers can cancel or reschedule a class (48 hours notice) and affected members can keep their spot or get a refund.
5. **Roles.** Three roles with separate screens: member, trainer, admin. Access is enforced by Supabase Row Level Security, not only by the interface.
6. **Admin panel.** Admins see bookings and waitlists, can cancel or promote, create sessions, and view statistics and CSV reports.
7. **Usability.** Search and filters, profile editing with photo, reviews, news, and a language switch (Kazakh, Russian, English).
8. **Assistant (extra).** A chat assistant helps members choose a class. It is optional and falls back to simple built-in matching when no AI key is set.
9. **Quality.** Automated tests for the main logic, a README with run steps, seed data, and an honest record of AI use.

## Success criteria

- All 4 demo components work: 5+ functions, multi-language, search, admin panel (status in the README).
- `npm install`, `npm run dev` and `npm test` run on a clean clone.
- No private keys in the repository.