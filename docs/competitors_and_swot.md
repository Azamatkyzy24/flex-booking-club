# Competitor analysis and SWOT

## Competitors

| Product | What it offers | Strengths | Weaknesses (for a small local gym) |
|---|---|---|---|
| Glofox | Members browse the timetable, book classes and buy services in a branded app or web; email/SMS reminders; waitlists; memberships, packs and credits | Complete feature set, branded app | Paid per location (from about $79/month), more with a branded app; onboarding takes effort |
| Mindbody | Bookings, memberships, payments, marketing; ClassPass marketplace; branded app | Large marketplace, many integrations | Expensive and complex for a single club |
| World Class (Kazakhstan) | App with group class schedule, sign-up for workouts and spa services, club card freeze | Local, well known | Only for its own clubs, not a system a gym can reuse |
| 1Fit (Almaty) | One membership for 398+ gyms and studios, app with map and QR entry | Wide choice for the customer | Aggregator, the gym does not control its own booking and rules |
| Underground Fitness (Astana) | Contactless entry, schedule and sign-up, occupancy monitoring | Modern single-club experience | Tied to one club |

## Comparison

| Feature | GymFlow | Glofox / Mindbody | Club apps |
|---|---|---|---|
| Class booking | Yes | Yes | Yes |
| Waitlist with auto-promotion | Yes | Yes | Unknown |
| Wallet deposit and refund rules | Yes | Yes | Unknown |
| Trainer reschedule with member choice | Yes | Limited | No |
| Kazakh / Russian / English | Partly | Mostly English | Local languages |
| Free and open to adapt | Yes | No (subscription) | No |

## SWOT of GymFlow

| | |
|---|---|
| **Strengths** | Booking and money logic only in locked database functions; role-based access with RLS; waitlist, reschedule and refund flows; admin statistics; 132 automated tests; Kazakh/Russian/English; free to run. |
| **Weaknesses** | No real payment provider (wallet is simulated); translations incomplete; the database cannot be rebuilt from the migrations alone; messages refresh by polling (60 s); small team and short time; no mobile app. |
| **Opportunities** | Local gyms that cannot afford Glofox or Mindbody; Kazakh-language interface; adding a payment provider (e.g. a local gateway), push notifications, QR check-in. |
| **Threats** | Established products with large budgets; users trust big brands; security mistakes in a student project; dependence on one hosted backend (Supabase) and the free tier limits. |

## Sources

- Glofox: https://www.glofox.com
- Mindbody: https://www.mindbodyonline.com
- Capterra pricing and reviews: https://www.capterra.com
- 1Fit Almaty: https://1fit.app/en/almaty
- World Class and Underground Fitness app pages: https://apps.apple.com (ids 1594640844, 1545161217, 6744117035)