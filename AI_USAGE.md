# AI usage

This file says which AI tools our team used, for what, and what we checked or changed. Student IDs only, no names.

## Tools

| Tool | Used by | For what |
|---|---|---|
| Lovable | Whole team (first version) | Generated the first prototype: pages, the first database tables and the demo rows. The commits by `gpt-engineer-app[bot]` in the history come from it. We then changed and extended it ourselves. |
| Claude (Anthropic) | 24B031602, 24B031599, 24B031595, 24B032158 | Wrote and explained SQL functions, React pages and tests; helped find errors; explained Git commands. |
| ChatGPT | 24B031699 | Requirements and booking scenarios, rescheduling rules and tests, colour palette and navigation layout. |
| Gemini (Google) | The running app | The AI chat assistant uses it to write answers (see below). Not used to write our code. |

## What each member used AI for, and what was checked

| Student ID | Task | What AI gave | What we checked or changed |
|---|---|---|---|
| 24B031602 | Trainer portal, trainer pages, photos | Page layout, photo support, database changes | Ran the SQL in Supabase and used the portal as a trainer; asked for design changes |
| 24B031602 | Trainer cancels a class, with refunds | SQL function, button, message at the top of the site, tests | Chose the rules (full deposit refunded); tested cancel, refund and message in the app; asked for a line-by-line explanation |
| 24B031602 | Trainer reschedules a class | Two SQL functions, dialog, "Keep my spot" and "Refund" buttons | Agreed to the 48-hour rule and the 1 to 7 day window; fixed a "function not found in schema cache" error by running the SQL first |
| 24B031602 | Demo data (classes, news) | SQL scripts | Ran them in Supabase; asked for class titles that match each trainer's specialty after a bad suggestion in the assistant |
| 24B031602 | AI chat assistant | Chat window, built-in matching, safety checks, tests | Chose the free Gemini API; kept the key on the server only; found and fixed a silent failure caused by Node.js 20 (Node 22 is needed) |
| 24B031699 | Requirements, rescheduling, theme, navigation | Requirement lists, TypeScript and SQL guidance, test cases, colour palettes, layout ideas | Selected the rules, adjusted them (rescheduling allowed any time before the start, refund protection added), ran 14 rescheduling tests, checked the layout in the browser |
| 24B031595 | Waitlist, admin role, admin page, statistics | SQL functions and triggers, admin page, statistics page | Compared with `book_workout`, changed the lock order and permissions, tested with two accounts, found and fixed a missing trigger for deleted bookings |
| 24B032158 | Tests, profile editing, photos, languages | Test files, patches for code and SQL, dictionaries, report template | Ran the tests, read Supabase's "destructive operation" warning before running SQL, uploaded a photo by hand to test storage, fixed a test that failed on newer Node.js versions |
| 24B031599 | Memberships, upgrade, reviews, ER diagram, seed | Migrations, pages, tests, diagram, demo data script | Ran the SQL in Supabase, tested buying, booking and upgrading on a local copy and on the site, found and restored helper functions that a later commit had deleted by accident |

## Where AI was wrong or incomplete, and what we did

- A new database function was missing on the live site until the SQL was run in Supabase: the app showed "Could not find the function ... in the schema cache". We learned that a database change is not finished until the SQL has been run.
- The team database still had an old version of the cancel function, so late cancellation did not keep the deposit. Passing tests did not show it. We checked the live site and applied the fix.
- A later commit removed helper functions that an earlier commit had added. The test caught it and the functions were restored.
- Automatic waitlist booking did not start when a booking row was deleted. A second trigger was added.
- The AI chat assistant silently used its fallback when the server could not start the Supabase login check on Node.js 20. We added logging, found the message and moved to Node.js 22.
- AI cannot test real Supabase Storage or the real Gemini API from its own environment. We tested those by hand.

## The AI chat assistant inside the app

- It asks what workout type and price the member wants, then suggests classes and trainers.
- It uses Google Gemini through our server. The API key is stored only on the server in `.env.local`, which git ignores, so it is never in the repository or in the browser.
- Only signed-in members can use it, each member is limited to 20 messages per 10 minutes, and messages are limited to 300 characters.
- The AI never decides which classes exist. Our code checks its answer and removes any class that is not in the list of real upcoming classes, so it cannot show a made-up class.
- Only the member's chat messages and the public list of classes are sent to Gemini. Names, emails and wallet balances are not sent.
- If there is no key, or Gemini fails, the chat uses its built-in keyword matching, so the member never sees an error.

## Our rules for using AI

- We read AI code before we use it, and we have to be able to explain it.
- Money and booking rules are kept in the database, never only in the browser.
- We run the automated tests (`npm test`) and test the feature by hand on the site.
- No passwords or API keys go into the repository.